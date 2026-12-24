# Drako en la nieve

Drako baja una montaña en monopatín de nieve (tabla de skate con esquís en vez de ruedas). Para niños que quizá aún no leen: la tabla baja sola, no se cae ni se sale, y los avisos importantes se dicen en voz alta.

- **Girar**: pulgar izquierdo, o flechas / `A` y `D`. Adelante acelera y atrás frena.
- **Saltar** (`Espacio`) y **Truco** (`E`): en el aire hace voltereta de tabla, giro o mortal; en el suelo, un ladrido y un empujón.
- **Tres estrellas**: llegar, 24 huesos y 8 trucos. No hace falta ganarlas en la misma bajada. Con las tres, Drako lleva una bufanda roja aquí y en la playa.

`js/pista.js` tiene el trazado, las rampas, los huesos y los premios; `js/bajada.js`, la física. Si cambias el trazado o las cotas: `node apps/nieve/mundo/generar.mjs`. Tests: `node --test apps/nieve/test/*.test.js`.
