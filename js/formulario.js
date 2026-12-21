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

        const boton = document.querySelector('main form button[type="submit"]');
        boton.addEventListener("click", this.analizar.bind(this));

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
        event.preventDefault();
        this.puntuacion = 0;

        const form = event.target.closest("form");

        const numero = form.querySelector('input[name="numero-etapa"]').value;
        if (Number(numero) == 15) this.puntuacion++;

        const fecha = form.querySelector('input[name="fecha"]').value;
        if (fecha == "2026-09-06") this.puntuacion++;

        const salida = form.querySelector('select[name="salida"]').value;
        if (salida == "Palma del Río") this.puntuacion++;

      const llegada = form.querySelector('select[name="llegada"]').value;
        if (llegada == "Córdoba") this.puntuacion++;

        const tipo = form.querySelector('input[name="tipo"][value="media-montaña"]');
        if (tipo.checked) this.puntuacion++;

        const puerto = form.querySelector('input[name="hitos"][value="puerto-montaña"]');
        const sprint = form.querySelector('input[name="hitos"][value="sprint-intermedio"]');
        const sprintBonificado = form.querySelector('input[name="hitos"][value="sprint-bonificado"]');
        if (puerto.checked || sprint.checked || sprintBonificado.checked) this.puntuacion++;

        this.dureza = form.querySelector('input[name="dureza"]').value;

        const longitud = form.querySelector('input[name="longitud"]').value;
        if (Number(longitud) == 110.2) this.puntuacion++;

        const desnivel = form.querySelector('input[name="desnivel"]').value;
        if (Number(desnivel) == 1797) this.puntuacion++;

        this.descripcion = form.querySelector('textarea[name="descripcion"]').value;

        this.usuario = form.querySelector('input[name="usuario"]').value;

        this.calificar();
    }

    calificar() {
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
