// buscador.js
// Buscador de contenidos del documento actual del proyecto LaVuelta2026
// Version 1.0 06/11/2026 Samuel García García - UO307097

"use strict";

class Buscador {
    constructor() {
        // Búsqueda al pulsar la lupa
        const lupa = document.querySelector("search label img");
        lupa.addEventListener("click", this.buscar.bind(this));

        // Búsqueda al pulsar la tecla intro en el campo de búsqueda
        this.entrada = document.querySelector("search input");
        this.entrada.addEventListener("keypress", this.pulsarTecla.bind(this));
    }

    pulsarTecla(event) {
        if (event.key == "Enter") this.buscar();
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto = this.entrada.value.trim();

        if (texto != "") {
            // 1) Expresión regular: todas las apariciones, sin distinguir mayúsculas/minúsculas
            const regexp = new RegExp(texto, "gi");

            // 2) Nodos de texto del body del documento
            const nodos = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            // 3) Primer nodo a analizar
            let nodo = nodos.nextNode();

            // 4) Se guardan los nodos que contienen el texto buscado
            while (nodo != null) {
                // lastIndex se reinicia porque test() con "g" continúa desde la última coincidencia
                regexp.lastIndex = 0;
                if (regexp.test(nodo.textContent)) resultados.push(nodo);
                nodo = nodos.nextNode();
            }

            // 5) Se resalta cada aparición con el elemento <mark>
            resultados.forEach(resultado => {
                if (resultado.parentElement != null) {
                    const new_text = resultado.textContent.replaceAll(regexp, "<mark>$&</mark>");
                    resultado.parentElement.innerHTML = new_text;
                }
            });
        }
    }

    limpiar_busqueda() {
        const marcas = document.querySelectorAll("mark");
        marcas.forEach(marca => marca.replaceWith(document.createTextNode(marca.textContent)));
        document.querySelector("body").normalize();
    }
}

const buscador = new Buscador();
