# Guia de prompts para imagens

Este guia mostra como gerar as imagens dos veículos usadas na galeria da Ace Motors. Cada veículo tem uma galeria com quatro slots fixos, e todas as imagens seguem o mesmo estilo de estúdio, para que o catálogo tenha uma aparência uniforme.

Os prompts deste documento estão em inglês, porque a maioria dos geradores de imagem entende melhor esse idioma. O texto ao redor está em português.

## Estilo base

Todo prompt começa com o bloco de estilo abaixo. Ele define o fundo, a iluminação e o formato, e não deve ser alterado de um veículo para outro.

```
Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

As regras do estilo são:

- Fundo cinza carvão escuro, cor `#121212`, sem gradientes nem cenário.
- Um único feixe de luz branca suave vindo de cima.
- Um reflexo dourado e quente no piso preto brilhante, abaixo do veículo.
- Sem texto, sem logotipos e sem pessoas na imagem.
- Foto realista, em formato 3:2.

## Slots da galeria

Cada veículo tem quatro imagens, sempre na mesma ordem:

| Slot | Nome        | Enquadramento                                      |
|------|-------------|----------------------------------------------------|
| 1    | Profile     | Vista lateral completa. É a imagem de capa.        |
| 2    | Three-quarter front | Vista de três quartos pela frente, mostrando a lateral e a frente. |
| 3    | Interior    | Vista do interior, com foco nos bancos e no painel. |
| 4    | Detail      | Close de um detalhe, como roda, farol, motor ou painel. |

Os prompts de cada veículo abaixo são para o slot 1 (profile). Para gerar os outros slots, mantenha o bloco de estilo base e troque apenas a frase do enquadramento pelo texto do slot. Por exemplo, para o slot 2 use `three-quarter front view, showing the front and the side of the vehicle`.

## Prompts por veículo

Cada prompt usa o nome, a descrição e a categoria do veículo no cadastro. Os textos de descrição foram traduzidos para o inglês.

### 1. Ace Voltage R

Categorias: Carros, Elétricos.

```
Ace Voltage R, an all-electric hypercar with four motors and 1,900 hp, sleek sports car body, Cars and Electric category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 2. Ace Silverline E

Categorias: Carros, Elétricos.

```
Ace Silverline E, an electric performance sedan with all-wheel drive, Cars and Electric category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 3. Ace Stormbreaker

Categorias: Carros, Híbridos.

```
Ace Stormbreaker, a plug-in hybrid supercar with a V12 engine, Cars and Hybrid category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 4. Ace Monarch V16

Categorias: Carros, Híbridos. Produto com status OUT_OF_STOCK no seed.

```
Ace Monarch V16, a hybrid hypercar with a V16 engine, limited series of 250 units, Cars and Hybrid category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 5. Ace Apex RS

Categorias: Carros, Combustão.

```
Ace Apex RS, a track-focused sports car with a 4.0 litre naturally aspirated engine, Cars and Combustion category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 6. Ace Heritage V12

Categorias: Carros, Combustão. Produto com status INACTIVE no seed.

```
Ace Heritage V12, a grand tourer with a naturally aspirated 800 hp V12 engine, Cars and Combustion category. Side profile view, full vehicle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 7. Ace Whirlwind H6

Categorias: Helicópteros, Combustão.

```
Ace Whirlwind H6, a single-engine executive helicopter for up to six passengers, Helicopters and Combustion category. Side profile view, full aircraft visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 8. Ace Zipline S

Categorias: Micromobilidade, Elétricos.

```
Ace Zipline S, a high performance electric kick scooter with two motors, Micromobility and Electric category. Side profile view, full scooter visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 9. Ace Razor V4

Categorias: Motos, Combustão.

```
Ace Razor V4, a superbike with a 1,100 cc V4 engine, Motorcycles and Combustion category. Side profile view, full motorcycle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 10. Ace Altitude 300

Categorias: Jatos executivos, Combustão.

```
Ace Altitude 300, a light executive jet for up to ten passengers, Executive Jets and Combustion category. Side profile view, full aircraft visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 11. Ace Wavecrest E8

Categorias: Embarcações, Elétricos.

```
Ace Wavecrest E8, an electric hydrofoil boat that rides above the water, Boats and Electric category. Side profile view, full boat visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 12. Ace Oceanic 80

Categorias: Embarcações, Combustão.

```
Ace Oceanic 80, an 80-foot luxury motor yacht with four suites and a flybridge, Boats and Combustion category. Side profile view, full yacht visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 13. Ace Altitude 600

Categorias: Jatos executivos, Combustão.

```
Ace Altitude 600, a mid-size executive jet for intercontinental flights, Executive Jets and Combustion category. Side profile view, full aircraft visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

### 14. Ace Razor E

Categorias: Motos, Elétricos.

```
Ace Razor E, a sporty electric motorcycle with a 200 km range, Motorcycles and Electric category. Side profile view, full motorcycle visible. Studio product photography, pure dark charcoal #121212 background, a single soft white beam of light from directly above, a warm golden reflection pool on a glossy black floor, no text, no logos, no people, photorealistic, 3:2 aspect ratio.
```

## Entrega

As imagens finais devem atender ao que a API exige:

- Formato WebP.
- Resolução de 2400 × 1600 pixels.
- Tamanho menor que 5 MB.

Gere sempre na resolução final, porque redimensionar uma imagem menor pode deixar a qualidade abaixo do esperado na galeria.
