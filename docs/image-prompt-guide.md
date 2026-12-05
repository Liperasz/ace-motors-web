# Guia de prompts para imagens (Gemini web)

Este guia traz os prompts de todas as imagens da galeria da Ace Motors, para gerar pelo Gemini no site. São 14 veículos × 4 slots = 56 imagens, cada uma com o seu prompt.

Organização no Gemini:

- **Um chat por veículo.** Todas as quatro imagens de um veículo ficam no mesmo chat, assim o gerador mantém a cor, as rodas e a iluminação de uma imagem para a outra.
- **Primeira mensagem de cada chat:** anexe o arquivo PNG do símbolo (veja **Símbolo da marca**) junto com a mensagem de referência. Essa mensagem não gera imagem.
- **Depois:** envie os prompts dos slots 1 a 4, nessa ordem, cada um em uma mensagem.

Os prompts estão em inglês, porque o Gemini entende melhor esse idioma. O texto ao redor está em português.

## Estilo base

Todo prompt de imagem começa com o bloco de estilo abaixo. Ele define o fundo, a iluminação e o formato.

```
Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio.
```

As regras do estilo são:

- Fundo cinza carvão escuro, cor `#121212`, sem gradientes nem cenário.
- Um único feixe de luz branca suave vindo de cima.
- Um reflexo dourado e quente no piso preto brilhante, abaixo do veículo.
- Sem texto e sem pessoas na imagem.
- Foto realista, em formato 3:2.

## Símbolo da marca

O símbolo é anexado como imagem, porque o gerador não conhece o desenho da marca e tende a inventar um símbolo parecido. Usamos só o símbolo, sem o nome da marca.

O arquivo depende da cor da carroceria do veículo, para o símbolo ter contraste:

| Cor da carroceria | Arquivo de origem | Imagem a anexar | Cores do símbolo |
|---|---|---|---|
| Clara (branco, prata) | `brand/10-symbol-only-light.svg` | `10-symbol-only-light.png` | azul-marinho escuro (`#0F2D51`, `#202328`) |
| Escura (preto, grafite, azul escuro, verde, vermelho, cinza escuro) | `brand/11-symbol-only-dark.svg` | `11-symbol-only-dark.png` | branco e azul (`#F8FAFC`, `#3B82F6`) |

Antes da primeira imagem, converta o SVG para PNG com fundo transparente, de pelo menos 1024 px de largura, mantendo o nome base (por exemplo, com `rsvg-convert` ou Inkscape).

## Onde o símbolo aparece

O símbolo fica **somente na frente ou na traseira do veículo**. Ele não aparece na lateral, nem no interior.

- **Slot 1 (Profile):** sem símbolo. De lado, a frente e a traseira não aparecem de forma legível.
- **Slot 2 (Three-quarter front):** símbolo na frente do veículo.
- **Slot 3 (Interior):** sem símbolo.
- **Slot 4 (Detail):** o detalhe é sempre um close da traseira, e o símbolo fica na traseira.

Nos prompts, cada slot diz explicitamente se deve ou não ter o símbolo, e onde.

## Slots da galeria

| Slot | Nome        | Enquadramento                                      |
|------|-------------|----------------------------------------------------|
| 1    | Profile     | Vista lateral completa. É a imagem de capa.        |
| 2    | Three-quarter front | Vista de três quartos pela frente, mostrando a lateral e a frente. |
| 3    | Interior    | Vista do interior, com foco nos bancos e no painel. |
| 4    | Detail      | Close da traseira do veículo (lanterna, difusor, escapamento, etc.). |

Para veículos sem cabine (motos, scooter, barcos), o slot 3 mostra o posto de comando: guidão, painel ou cockpit. Para helicópteros e jatos, o slot 4 mostra a cauda.

## Cuidados no Gemini

- **Proporção 3:2:** o Gemini pode gerar em outra proporção. Se isso acontecer, recorte ou ajuste para 3:2 antes de exportar, sem achatar o veículo.
- **Resolução:** a entrega precisa ser 2400 × 1600 px. Se o Gemini entregar menor, não amplie sem checar a qualidade.
- **Marca d'água:** confira se o Gemini colocou alguma marca visível na imagem. Se colocou, ela não pode aparecer na galeria.
- **Interior e lateral sem símbolo:** se o Gemini inserir um símbolo nesses slots, peça para remover antes de seguir.

## Prompts por veículo

### 1. Ace Voltage R

Categorias: Carros, Elétricos. Carroceria grafite (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Voltage R in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Voltage R, an all-electric hypercar with four motors and 1,900 hp, low wide sleek sports car body in satin graphite paint with a long hood and a sculpted side intake. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same satin graphite paint, same wheels, same lighting. Ace Voltage R, aggressive front splitter and narrow LED headlights. Three-quarter front view, showing the front and the side of the vehicle, wheels turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the front nose. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same satin graphite exterior, same lighting. Ace Voltage R interior with two carbon fibre bucket seats in black Alcantara and a flat-bottom steering wheel with a large digital display. Interior view centred on the seats and the dashboard. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same satin graphite paint, same lighting. Close-up of the rear of the Ace Voltage R: a full-width light bar at the rear, a carbon fibre diffuser with two exit vents, low profile rear tyres. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the rear panel between the light bar and the diffuser. Keep it exactly as in the reference.
```

### 2. Ace Silverline E

Categorias: Carros, Elétricos. Carroceria prata (clara), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Silverline E in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Silverline E, an electric performance sedan with all-wheel drive, four-door body with a fastback roofline, polished silver paint and flush door handles. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same polished silver paint, same wheels, same lighting. Ace Silverline E, closed front grille panel with thin LED light bars and a clean front bumper. Three-quarter front view, showing the front and the side of the vehicle, the front wheel turned toward the camera. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the centre of the closed grille panel. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same polished silver exterior, same lighting. Ace Silverline E interior with light grey leather seats with silver stitching, a wide central touchscreen and aluminium trim on the dashboard. Interior view from the driver's seat, centred on the dashboard and the steering wheel. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same polished silver paint, same lighting. Close-up of the rear of the Ace Silverline E: a slim full-width tail light with a light bar, a clean rear bumper and the rear number plate area. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the centre of the rear bumper below the tail light. Keep it exactly as in the reference.
```

### 3. Ace Stormbreaker

Categorias: Carros, Híbridos. Carroceria azul escuro (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Stormbreaker in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Stormbreaker, a plug-in hybrid supercar with a V12 engine, mid-engine layout, dramatic wedge body with a deep front splitter and a tall rear wing, metallic dark blue paint. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same metallic dark blue paint, same wheels, same lighting. Ace Stormbreaker, twin front air ducts and a low nose with a wide splitter. Three-quarter front view, showing the front and the side of the vehicle, the front wheels turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the nose between the air ducts. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same metallic dark blue exterior, same lighting. Ace Stormbreaker interior with two racing seats in dark blue leather with red stitching, a carbon fibre centre console with a gear selector and a digital instrument cluster. Interior view centred on the seats and the console. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same metallic dark blue paint, same lighting. Close-up of the rear engine cover of the Ace Stormbreaker, with exposed intake vents, a glimpse of the V12 engine behind a clear section and the rear light strip. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the rear engine cover above the vents. Keep it exactly as in the reference.
```

### 4. Ace Monarch V16

Categorias: Carros, Híbridos. Produto com status OUT_OF_STOCK no seed. Carroceria preta brilhante (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Monarch V16 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Monarch V16, a hybrid hypercar with a V16 engine, limited series of 250 units, long low body in gloss black with gold accent lines along the sills and a dramatic fastback roof. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same gloss black body with gold accent lines, same wheels, same lighting. Ace Monarch V16, a wide and low front fascia with a split lower intake. Three-quarter front view, showing the front and the side of the vehicle, the front wheels turned slightly toward the camera. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the front fascia above the lower intake. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same gloss black exterior, same lighting. Ace Monarch V16 interior with two sculpted seats in black leather with gold stitching, a central tunnel in brushed gold metal and a thin flat-bottom steering wheel. Interior view centred on the seats and the steering wheel. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same gloss black body, same lighting. Close-up of the rear of the Ace Monarch V16: twin gold-plated exhaust outlets set into a black ceramic panel, with a thin gold accent line along the rear diffuser. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the black ceramic panel centred between the two exhaust outlets. Keep it exactly as in the reference.
```

### 5. Ace Apex RS

Categorias: Carros, Combustão. Carroceria branca fosca (clara), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Apex RS in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Apex RS, a track-focused sports car with a 4.0 litre naturally aspirated engine, lightweight body in matte white, a fixed rear spoiler and wide arches with a racing stance. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same matte white body, same wheels, same lighting. Ace Apex RS, a front splitter with a carbon fibre lip and a wide mesh grille. Three-quarter front view, showing the front and the side of the vehicle, the front wheels turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the centre of the front grille mesh. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same matte white exterior, same lighting. Ace Apex RS interior with lightweight racing bucket seats in black cloth with red harnesses, a thick flat-bottom steering wheel and a simple analogue gauge cluster. Interior view centred on the seats and the steering wheel. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same matte white body, same lighting. Close-up of the rear of the Ace Apex RS: a fixed rear spoiler with a carbon fibre edge, a quad exhaust with polished tips and a rear diffuser. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the centre of the rear bumper below the spoiler. Keep it exactly as in the reference.
```

### 6. Ace Heritage V12

Categorias: Carros, Combustão. Produto com status INACTIVE no seed. Carroceria verde-inglês escuro (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Heritage V12 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Heritage V12, a grand tourer with a naturally aspirated 800 hp V12 engine, long front bonnet, a classic two-door coupe body in deep British racing green with chrome details. Side profile view, full vehicle visible, wheels parallel to the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same car as the previous image in this chat: same deep British racing green paint, same wheels, same lighting. Ace Heritage V12, a long bonnet with a chrome vent, round classic headlights and a chrome grille. Three-quarter front view, showing the front and the side of the vehicle, the front wheel turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the chrome grille. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same car as the previous images in this chat: same deep British racing green exterior, same lighting. Ace Heritage V12 interior with two wide seats in tan leather with diamond stitching, a wood-veneer dashboard and a classic three-spoke steering wheel with a chrome horn ring. Interior view centred on the dashboard and the seats. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same car as the previous images in this chat: same deep British racing green paint, same lighting. Close-up of the rear of the Ace Heritage V12: a chrome-trimmed boot lid, round classic tail lamps and a chrome bumper. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the boot lid between the tail lamps. Keep it exactly as in the reference.
```

### 7. Ace Whirlwind H6

Categorias: Helicópteros, Combustão. Fuselagem branca (clara), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Whirlwind H6 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Whirlwind H6, a single-engine executive helicopter for up to six passengers, white fuselage with a dark blue lower stripe, a glass cabin and skid landing gear, rotor blades at rest. Side profile view, full aircraft visible, level on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same aircraft as the previous image in this chat: same white fuselage and dark blue stripe, same lighting. Ace Whirlwind H6, a large curved windscreen and a rounded nose, with the skids visible on the floor. Three-quarter front view, showing the front and the side of the aircraft. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the centre of the nose below the windscreen. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same aircraft as the previous images in this chat: same white exterior, same lighting. Ace Whirlwind H6 cabin with six grey leather seats in two rows, a wooden floor panel and a wide window on each side, and a forward cockpit instrument panel visible. Interior view from the rear of the cabin, centred on the seats and the cockpit panel. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same aircraft as the previous images in this chat: same white fuselage, same lighting. Close-up of the tail of the Ace Whirlwind H6: the tail boom, the tail rotor fin with a dark blue tip and the rear navigation light. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the tail boom just below the tail fin. Keep it exactly as in the reference.
```

### 8. Ace Zipline S

Categorias: Micromobilidade, Elétricos. Carroceria preta fosca (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Zipline S in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Zipline S, a high performance electric kick scooter with two motors, matte black aluminium deck, thick tyres and a slim folding stem with a black handlebar. Side profile view, full scooter visible, standing level on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same scooter as the previous image in this chat: same matte black deck and frame, same lighting. Ace Zipline S, a wide front fork and a black handlebar with a small headlight. Three-quarter front view, showing the front and the side of the scooter, the handlebar turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the front handlebar cover. Keep it exactly as in the reference.
```

**Slot 3 — Cockpit**

```
Same scooter as the previous images in this chat: same matte black frame, same lighting. Ace Zipline S cockpit view: a round digital display showing speed, a brake lever and a throttle grip in black rubber. View centred on the display and the handlebar grips. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same scooter as the previous images in this chat: same matte black frame, same lighting. Close-up of the rear of the Ace Zipline S: the rear fender, the rear light and the rear hub motor cover. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the rear fender below the rear light. Keep it exactly as in the reference.
```

### 9. Ace Razor V4

Categorias: Motos, Combustão. Carenagem vermelha e preta fosca (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Razor V4 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Razor V4, a superbike with a 1,100 cc V4 engine, sharp fairing in matte red and black, a sport seat and an upswept exhaust. Side profile view, full motorcycle visible, upright on its two wheels on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same motorcycle as the previous image in this chat: same matte red and black fairing, same wheels, same lighting. Ace Razor V4, a twin headlight nose and a wide windscreen. Three-quarter front view, showing the front and the side of the motorcycle, the front wheel turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the front fairing above the headlights. Keep it exactly as in the reference.
```

**Slot 3 — Cockpit**

```
Same motorcycle as the previous images in this chat: same matte red and black fairing, same lighting. Ace Razor V4 cockpit view of the handlebar with clip-on bars, a digital instrument cluster with a round tachometer and a gear indicator, and a red rubber grip. View centred on the instrument cluster and the handlebar. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same motorcycle as the previous images in this chat: same matte red and black fairing, same lighting. Close-up of the rear of the Ace Razor V4: the single-seat tail cowl with a red stripe, a titanium exhaust outlet and the rear light. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the tail cowl above the rear light. Keep it exactly as in the reference.
```

### 10. Ace Altitude 300

Categorias: Jatos executivos, Combustão. Fuselagem branca (clara), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Altitude 300 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Altitude 300, a light executive jet for up to ten passengers, white fuselage with a silver belly and a blue cheatline, swept wings with winglets and a T-tail, landing gear retracted. Side profile view, full aircraft visible, level on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same aircraft as the previous image in this chat: same white fuselage and blue cheatline, same lighting. Ace Altitude 300, a rounded nose with a glass cockpit windscreen and the nose gear visible. Three-quarter front view, showing the front and the side of the aircraft. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the nose below the cockpit windscreen. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same aircraft as the previous images in this chat: same white exterior, same lighting. Ace Altitude 300 cabin with cream leather club seats around a small walnut table, warm ambient lighting along the ceiling and oval windows. Interior view looking down the cabin from the front, centred on the seats and the table. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same aircraft as the previous images in this chat: same white fuselage, same lighting. Close-up of the tail of the Ace Altitude 300: the T-tail fin, the rear fuselage cone and the titanium exhaust outlet below it. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the rear fuselage cone just below the tail fin. Keep it exactly as in the reference.
```

### 11. Ace Wavecrest E8

Categorias: Embarcações, Elétricos. Casco branco (claro), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Wavecrest E8 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Wavecrest E8, an electric hydrofoil boat that rides above the water, sleek white hull on a pair of long carbon fibre foils, a low open deck and a tall curved windscreen. Side profile view, full boat visible, the hull raised above a small wake on a dark reflective surface. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same boat as the previous image in this chat: same white hull and carbon fibre foils, same lighting. Ace Wavecrest E8, a sharp pointed bow and a foil strut visible below the hull. Three-quarter front view, showing the front and the side of the boat, the bow pointing toward the camera. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the centre of the bow. Keep it exactly as in the reference.
```

**Slot 3 — Cockpit**

```
Same boat as the previous images in this chat: same white hull, same lighting. Ace Wavecrest E8 cockpit with two low white bucket seats in grey fabric, a flat steering wheel and a wide digital display on the dashboard. Cockpit view centred on the display and the steering wheel. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same boat as the previous images in this chat: same white hull, same lighting. Close-up of the stern of the Ace Wavecrest E8: the transom, the rear electric drive unit with a polished aluminium housing and the rear hull lights. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the centre of the transom above the drive unit. Keep it exactly as in the reference.
```

### 12. Ace Oceanic 80

Categorias: Embarcações, Combustão. Casco branco (claro), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Oceanic 80 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Oceanic 80, an 80-foot luxury motor yacht with four suites and a flybridge, white hull with a dark navy boot stripe, a teak deck and a tall flybridge. Side profile view, full yacht visible, the hull on calm water with a soft reflection. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same yacht as the previous image in this chat: same white hull and navy boot stripe, same lighting. Ace Oceanic 80, a raked bow and a wide bridge window. Three-quarter front view, showing the front and the side of the yacht, the bow angled toward the camera. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the front of the bridge above the windows. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same yacht as the previous images in this chat: same white exterior, same lighting. Ace Oceanic 80 main salon with a cream L-shaped sofa, a glossy walnut dining table and large windows with a sea view. Interior view across the salon, centred on the sofa and the table. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same yacht as the previous images in this chat: same white hull, same lighting. Close-up of the stern of the Ace Oceanic 80: a teak swim platform, a stainless steel boarding ladder and the rear hull with its navy boot stripe. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the centre of the transom above the swim platform. Keep it exactly as in the reference.
```

### 13. Ace Altitude 600

Categorias: Jatos executivos, Combustão. Fuselagem branca (clara), símbolo `10-symbol-only-light.png`.

**Mensagem inicial (anexe `10-symbol-only-light.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Altitude 600 in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Altitude 600, a mid-size executive jet for intercontinental flights, long white fuselage with a dark grey belly and a gold cheatline, swept wings with large winglets and a long nose. Side profile view, full aircraft visible, level on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same aircraft as the previous image in this chat: same white fuselage and gold cheatline, same lighting. Ace Altitude 600, a long pointed nose, a glass cockpit windscreen and wings with large winglets. Three-quarter front view, showing the front and the side of the aircraft, the nose gear visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 10-symbol-only-light.png, small and crisp, on the nose below the cockpit windscreen. Keep it exactly as in the reference.
```

**Slot 3 — Interior**

```
Same aircraft as the previous images in this chat: same white exterior, same lighting. Ace Altitude 600 bedroom cabin with a wide cream leather bed, a dark wood wardrobe panel and soft recessed ceiling lights. Interior view from the cabin entrance, centred on the bed and the panelled wall. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same aircraft as the previous images in this chat: same white fuselage, same lighting. Close-up of the tail of the Ace Altitude 600: the rear fuselage with its tail cone, the tail fin with a gold tip and the rear engine exhaust outlet. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 10-symbol-only-light.png attached earlier in this chat, small and crisp, on the rear fuselage cone just below the tail fin. Keep it exactly as in the reference.
```

### 14. Ace Razor E

Categorias: Motos, Elétricos. Carroceria cinza escuro fosco (escura), símbolo `11-symbol-only-dark.png`.

**Mensagem inicial (anexe `11-symbol-only-dark.png`)**

```
This is the Ace Motors symbol, the brand reference for the four images of the Ace Razor E in this chat. Remember it. Do not generate an image yet.
```

**Slot 1 — Profile**

```
Ace Razor E, a sporty electric motorcycle with a 200 km range, slim matte dark grey body with a neon green accent on the battery cover, a low sport seat and a compact frame with no exhaust. Side profile view, full motorcycle visible, upright on its two wheels on the floor. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 2 — Three-quarter front**

```
Same motorcycle as the previous image in this chat: same matte dark grey body with neon green accent, same wheels, same lighting. Ace Razor E, a single round headlight and a narrow front fairing. Three-quarter front view, showing the front and the side of the motorcycle, the front wheel turned slightly. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the attached reference file 11-symbol-only-dark.png, small and crisp, on the centre of the front fairing below the headlight. Keep it exactly as in the reference.
```

**Slot 3 — Cockpit**

```
Same motorcycle as the previous images in this chat: same matte dark grey body, same lighting. Ace Razor E cockpit view of the handlebar with a round digital display showing battery charge, a neon green throttle grip and a small bar-end mirror. View centred on the display and the handlebar. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Do not add any Ace Motors symbol to this image.
```

**Slot 4 — Detail**

```
Same motorcycle as the previous images in this chat: same matte dark grey body, same lighting. Close-up of the rear of the Ace Razor E: the LED tail light with a neon green edge, the rear hub motor housing and the rear mudguard. Macro product detail, shallow depth of field. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no people, photorealistic, 3:2 aspect ratio. Add the Ace Motors symbol from the same reference file 11-symbol-only-dark.png attached earlier in this chat, small and crisp, on the centre of the rear mudguard below the tail light. Keep it exactly as in the reference.
```

## Entrega

As imagens finais devem atender ao que a API exige:

- Formato WebP.
- Resolução de 2400 × 1600 pixels.
- Tamanho menor que 5 MB.

Gere sempre na resolução final, porque redimensionar uma imagem menor pode deixar a qualidade abaixo do esperado na galeria. Como o Gemini entrega PNG ou JPG, converta para WebP depois de gerar, sem perder a resolução.
