// formulario.js
// Análisis de las respuestas del juego «¿Conoces la etapa?» de juegos.html
// Version 1.0 06/11/2026 Samuel García García - UO307097

"use strict";

class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";
        this.resultado = null;

        // Al pulsar el botón de envío se analizan las respuestas
        const boton = document.querySelector('main form button[type="submit"]');
        boton.addEventListener("click", this.analizar.bind(this));

        // Los checkbox de los hitos funcionan de forma excluyente
        const hitos = document.querySelectorAll('main form input[name="hitos"]');
        hitos.forEach(hito => hito.addEventListener("click", this.marcarUnico.bind(this)));
    }

    marcarUnico(event) {
        const hitos = event.target.closest("form").querySelectorAll('input[name="hitos"]');
        hitos.forEach(hito => {
            if (hito != event.target) hito.checked = false;
        });
    }

    analizar(event) {
        // Evita que el formulario se envíe y se recargue la página, para poder mostrar la calificación
        event.preventDefault();
        this.puntuacion = 0;

        const form = event.target.closest("form");

        // 1. Número de la etapa
        const numero = form.querySelector('input[name="numero-etapa"]').value;
        if (Number(numero) == 15) this.puntuacion++;

        // 2. Fecha de la etapa
        const fecha = form.querySelector('input[name="fecha"]').value;
        if (fecha == "2026-09-06") this.puntuacion++;

        // 3. Lugar de salida
        const salida = form.querySelector('select[name="salida"]').value;
        if (salida == "Palma del Río") this.puntuacion++;

        // 4. Lugar de llegada
        const llegada = form.querySelector('select[name="llegada"]').value;
        if (llegada == "Córdoba") this.puntuacion++;

        // 5. Tipo de etapa
        const tipo = form.querySelector('input[name="tipo"][value="media-montaña"]');
        if (tipo.checked) this.puntuacion++;

        // 6. Hitos de la etapa: tiene dos puertos de tercera categoría y un sprint intermedio,
        // así que se acepta cualquiera de esos dos hitos (los checkbox son excluyentes)
        const puerto = form.querySelector('input[name="hitos"][value="puerto-montaña"]');
        const sprint = form.querySelector('input[name="hitos"][value="sprint-intermedio"]');
        if (puerto.checked || sprint.checked) this.puntuacion++;

        // 7. Dureza (no puntúa)
        this.dureza = form.querySelector('input[name="dureza"]').value;

        // 8. Longitud de la etapa en km
        const longitud = form.querySelector('input[name="longitud"]').value;
        if (Number(longitud) == 110.2) this.puntuacion++;

        // 9. Desnivel acumulado en metros
        const desnivel = form.querySelector('input[name="desnivel"]').value;
        if (Number(desnivel) == 1797) this.puntuacion++;

        // 10. Descripción (no puntúa)
        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;

        // Nombre del participante
        this.usuario = form.querySelector('input[name="usuario"]').value;

        this.calificar();
    }

    calificar() {
        // El párrafo se crea una sola vez, debajo del formulario; en envíos posteriores se actualiza
        if (this.resultado == null) {
            this.resultado = document.createElement("p");
            document.querySelector("main form").insertAdjacentElement("afterend", this.resultado);
        }
        this.resultado.textContent = this.usuario + " has obtenido " + this.puntuacion
            + " puntos, la dureza que has asignado a la etapa es " + this.dureza
            + " y tu descripción " + this.descripcion;
    }
}

const formulario = new Formulario();
