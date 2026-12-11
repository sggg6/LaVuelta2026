// menu.js
// Menú de navegación para dispositivos móviles del proyecto LaVuelta2026
// Version 1.0 06/11/2026 Samuel García García - UO307097

"use strict";

class Menu {
    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header nav");
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    desplegar() {
        const nav = document.querySelector("nav");
        const abierto = nav.classList.toggle("abierto");

        if (abierto) {
            this.boton.textContent = "x";
            this.boton.setAttribute("aria-expanded", "true");
        } else {
            this.boton.textContent = "☰";
            this.boton.setAttribute("aria-expanded", "false");
        }
    }
}

const menu = new Menu();
