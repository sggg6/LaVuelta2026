// buscador.js
// Buscador de la página actual
// Version 1.1 22/12/2026 Samuel García García - UO307097

"use strict";

class Buscador {
    constructor() {
        const lupa = document.querySelector("search label img");
        lupa.addEventListener("click", this.pulsarLupa.bind(this));

        this.entrada = document.querySelector("search input");
        this.entrada.addEventListener("keypress", this.pulsarTecla.bind(this));
    }

    pulsarLupa(event) {
        event.preventDefault();
        this.buscar();
    }

    pulsarTecla(event) {
        if (event.key == "Enter") this.buscar();
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto = this.entrada.value.trim();

        if (texto != "") {
            const regexp = new RegExp(texto, "gi");

            const nodos = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            let nodo = nodos.nextNode();

            while (nodo != null) {
                regexp.lastIndex = 0;
                if (regexp.test(nodo.textContent)) resultados.push(nodo);
                nodo = nodos.nextNode();
            }

            resultados.forEach(resultado => {
                if (resultado.parentElement != null) {
                    const new_text = resultado.textContent.replaceAll(regexp, "<mark>$&</mark>");
                    if (resultado.parentElement.querySelector("*") == null) {
                        resultado.parentElement.innerHTML = new_text;
                    } else {
                        // si el padre tiene enlaces o casillas, innerHTML los borraría
                        const auxiliar = document.createElement("mark");
                        resultado.replaceWith(auxiliar);
                        auxiliar.insertAdjacentHTML("afterend", new_text);
                        auxiliar.remove();
                    }
                }
            });

            this.irAlPrimerResultado();
        }
    }

    irAlPrimerResultado() {
        let primera = document.querySelector("main mark");
        if (primera == null) primera = document.querySelector("mark");

        if (primera != null) primera.scrollIntoView();
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach(marca => marca.replaceWith(document.createTextNode(marca.textContent)));
        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();
