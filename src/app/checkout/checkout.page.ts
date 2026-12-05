import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Address } from '../account/account.models';
import { AddressService } from '../account/address.service';
import { availableItems, availableTotal, Cart, CartItem } from '../cart/cart.models';
import { CartService } from '../cart/cart.service';
import { AuthService } from '../core/auth/auth.service';
import { MotionService } from '../core/motion/motion.service';
import { Countdown, formatClock, retryAfterSeconds } from '../core/errors/countdown';
import { ErrorHandlerService } from '../core/errors/error-handler.service';
import { ToastService } from '../core/toast/toast.service';
import { CouponValidation, Order } from '../orders/orders.models';
import { OrderService } from '../orders/order.service';
import { PaymentStepComponent } from '../orders/payment-step.component';
import { AddressFormComponent } from '../shared/address-form/address-form.component';
import { RevealDirective } from '../shared/motion/reveal.directive';
import { PageHeadingComponent } from '../shared/page-heading/page-heading.component';
import { CouponService } from './coupon.service';
import { StepperComponent } from './stepper.component';

const STEP_LABELS = ['Endereço', 'Cupom', 'Revisão', 'Pagamento'];
const ADDRESS_STEP = 0;
const ADDRESS_PAGE_SIZE = 10;
const COUPON_STEP = 1;
const REVIEW_STEP = 2;
const PAYMENT_STEP = 3;
const CHANGED_MESSAGE = 'Os valores mudaram desde a revisão. Confira o novo total.';
const COUPON_PAID_MESSAGE = 'Pedido confirmado. Seu cupom cobriu o valor total.';
const PAID_MESSAGE = 'Pagamento aprovado. Seu pedido já está sendo preparado.';

@Component({
  selector: 'am-checkout-page',
  imports: [
    CurrencyPipe,
    ReactiveFormsModule,
    RouterLink,
    AddressFormComponent,
    PaymentStepComponent,
    StepperComponent,
    PageHeadingComponent,
    RevealDirective,
  ],
  templateUrl: './checkout.page.html',
  styleUrl: './checkout.page.scss',
})
export class CheckoutPage implements OnInit {
  private readonly cartService = inject(CartService);
  private readonly addressService = inject(AddressService);
  private readonly couponService = inject(CouponService);
  private readonly orderService = inject(OrderService);
  private readonly auth = inject(AuthService);
  private readonly errorHandler = inject(ErrorHandlerService);
  private readonly toastService = inject(ToastService);
  private readonly router = inject(Router);
  private readonly motion = inject(MotionService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly flow = viewChild<ElementRef<HTMLElement>>('flow');

  protected readonly stepLabels = STEP_LABELS;
  protected readonly addressStep = ADDRESS_STEP;
  protected readonly couponStep = COUPON_STEP;
  protected readonly reviewStep = REVIEW_STEP;
  protected readonly paymentStep = PAYMENT_STEP;
  protected readonly couponControl = new FormControl('', { nonNullable: true });

  protected readonly step = signal(ADDRESS_STEP);
  protected readonly addresses = signal<Address[]>([]);
  protected readonly selectedAddressId = signal<number | null>(null);
  protected readonly addingAddress = signal(false);
  protected readonly hasMoreAddresses = signal(false);
  protected readonly loadingAddresses = signal(false);
  protected readonly coupon = signal<CouponValidation | null>(null);
  protected readonly couponError = signal<string | null>(null);

  // a simulação de cupom é limitada por cliente (429): o botão espera o Retry-After
  protected readonly couponWait = new Countdown(this.destroyRef);
  protected readonly couponLabel = computed(() =>
    this.couponWait.active() ? `Aplicar em ${formatClock(this.couponWait.remaining())}` : 'Aplicar',
  );
  protected readonly applying = signal(false);
  protected readonly submitting = signal(false);
  protected readonly messages = signal<string[]>([]);
  protected readonly order = signal<Order | null>(null);
  protected readonly pixPending = signal(false);

  protected readonly inactive = computed(() => this.auth.profile()?.status === 'INACTIVE');
  protected readonly items = computed<CartItem[]>(() => {
    const cart = this.cartService.cart();

    return cart ? availableItems(cart) : [];
  });
  protected readonly subtotal = computed(() => {
    const cart = this.cartService.cart();

    return cart ? availableTotal(cart) : 0;
  });
  protected readonly discount = computed(() => this.coupon()?.discount ?? 0);
  protected readonly total = computed(() => this.coupon()?.total ?? this.subtotal());
  private nextAddressPage = 0;

  protected readonly selectedAddress = computed(
    () => this.addresses().find((address) => address.id === this.selectedAddressId()) ?? null,
  );

  ngOnInit(): void {
    // conta desativada só vê o aviso: nada é carregado
    if (this.inactive()) {
      return;
    }

    this.cartService.load().subscribe({
      next: (cart) => this.leaveWhenEmpty(cart),
      error: (error) => this.errorHandler.handle(error),
    });

    this.loadMoreAddresses();
  }

  protected loadMoreAddresses(): void {
    if (this.loadingAddresses()) {
      return;
    }

    this.loadingAddresses.set(true);

    this.addressService.list(this.nextAddressPage, ADDRESS_PAGE_SIZE).subscribe({
      next: (page) => {
        // um endereço criado agora pode já estar na lista: não duplica
        this.addresses.update((current) => [
          ...current,
          ...page.content.filter((address) => !current.some((entry) => entry.id === address.id)),
        ]);
        this.hasMoreAddresses.set(page.page.number + 1 < page.page.totalPages);
        this.nextAddressPage++;
        this.loadingAddresses.set(false);
      },
      error: (error) => {
        this.loadingAddresses.set(false);
        this.errorHandler.handle(error);
      },
    });
  }

  protected formatAddress(address: Address): string {
    return `${address.street}, ${address.number} — ${address.neighborhood}, ${address.city}/${address.state}`;
  }

  protected onAddressSaved(address: Address): void {
    this.addresses.update((addresses) => [...addresses, address]);
    this.selectedAddressId.set(address.id);
    this.addingAddress.set(false);
  }

  protected goTo(step: number): void {
    this.messages.set([]);
    this.step.set(step);
    afterNextRender(() => this.bringFlowIntoView(), { injector: this.injector });
  }

  protected applyCoupon(): void {
    const code = this.couponControl.value.trim();

    if (!code || this.applying() || this.couponWait.active()) {
      return;
    }

    this.applying.set(true);
    this.couponError.set(null);

    this.couponService.validate(code, this.subtotal()).subscribe({
      next: (validation) => {
        this.applying.set(false);
        this.coupon.set(validation);
      },
      error: (error) => {
        this.applying.set(false);
        this.coupon.set(null);
        this.couponError.set(this.errorHandler.messages(error)[0]);

        const waitSeconds = retryAfterSeconds(error);

        if (waitSeconds !== null) {
          this.couponWait.start(waitSeconds);
        }
      },
    });
  }

  protected skipCoupon(): void {
    this.coupon.set(null);
    this.couponControl.setValue('');
    this.goTo(REVIEW_STEP);
  }

  protected confirm(): void {
    const addressId = this.selectedAddressId();

    if (this.submitting() || addressId === null) {
      return;
    }

    this.submitting.set(true);
    this.messages.set([]);

    this.orderService
      .checkout({
        addressId,
        couponCode: this.coupon()?.code,
        cartItemIds: this.items().map((item) => item.id),
        expectedTotal: this.total(),
      })
      .subscribe({
        next: (order) => {
          this.submitting.set(false);
          this.order.set(order);
          this.cartService.load().subscribe({ error: () => undefined });

          // o cupom cobriu o valor inteiro: o pedido já nasce pago e não há o que pagar
          if (order.status === 'PAID') {
            this.toastService.show(COUPON_PAID_MESSAGE);
            this.router.navigate(['/pedidos', order.id]);

            return;
          }

          this.goTo(PAYMENT_STEP);
        },
        error: (error) => {
          this.submitting.set(false);
          this.handleCheckoutError(error);
        },
      });
  }

  protected onPaid(): void {
    this.toastService.show(PAID_MESSAGE);
    this.router.navigate(['/pedidos', this.order()!.id]);
  }

  protected onPending(): void {
    this.pixPending.set(true);
  }

  // a etapa nova começa no topo do fluxo, caso a pessoa tenha rolado para baixo
  private bringFlowIntoView(): void {
    const flow = this.flow()?.nativeElement;
    const headerHeight = document.querySelector('am-header')?.getBoundingClientRect().height ?? 0;

    if (!flow || flow.getBoundingClientRect().top >= headerHeight) {
      return;
    }

    this.motion.scrollTo(flow.getBoundingClientRect().top + scrollY - headerHeight - 16);
  }

  private handleCheckoutError(error: unknown): void {
    if (!(error instanceof HttpErrorResponse) || error.status !== 409) {
      this.messages.set(this.errorHandler.messages(error));

      return;
    }

    // o preço mudou: recarrega o carrinho e recalcula o cupom antes de pedir nova confirmação
    this.cartService.load().subscribe({
      next: (cart) => {
        this.messages.set([CHANGED_MESSAGE]);

        if (!this.leaveWhenEmpty(cart)) {
          this.revalidateCoupon(cart);
        }
      },
      error: (loadError) => this.errorHandler.handle(loadError),
    });
  }

  private revalidateCoupon(cart: Cart): void {
    const current = this.coupon();

    if (!current) {
      return;
    }

    this.couponService.validate(current.code, availableTotal(cart)).subscribe({
      next: (validation) => this.coupon.set(validation),
      error: () => this.coupon.set(null),
    });
  }

  private leaveWhenEmpty(cart: Cart): boolean {
    if (availableItems(cart).length > 0) {
      return false;
    }

    this.router.navigate(['/carrinho']);

    return true;
  }
}
