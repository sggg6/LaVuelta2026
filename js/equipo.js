// equipo.js
// Información del equipo Red Bull - BORA - Hansgrohe en La Vuelta 2026
// Version 2.0 06/11/2026 Samuel García García - UO307097

"use strict";

class Ciclista {
    constructor(dorsal, nacionalidad, nacionalidadCodigo, nombre, apellidos, fechaNacimiento) {
        this.dorsal = dorsal;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
    }

    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    getDorsal() {
        return this.dorsal;
    }
        
    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.alineacion = [];
    }

    rellenarAtributos() {
        this.director = "Enrico Poitschke / Sven Vanthourenhout";
        this.categoria = "UCI WorldTeam";
        this.direccionWeb = "www.lavuelta.es/es/equipo/RBH/red-bull-bora-hansgrohe";
        this.paginaWeb = "https://" + this.direccionWeb;
    }

    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>"
            + "<li>Directores deportivos: " + this.director + "</li>"
            + "<li>Categoría: " + this.categoria + "</li>"
            + "</ul>";
    }

    getPaginaWeb() {
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.title = "Ficha del equipo en la página web oficial de La Vuelta";
        enlace.textContent = this.direccionWeb;

        const parrafo = document.createElement("p");
        parrafo.textContent = "Ficha del equipo en La Vuelta: ";
        parrafo.appendChild(enlace);

        document.querySelector("main section").appendChild(parrafo);
    }

    async leerEquipo() {
        try {
            const respuesta = await fetch("js/recursos/lavuelta.json");
            if (!respuesta.ok) throw new Error("No se ha podido leer el fichero lavuelta.json");
            const datos = await respuesta.json();
            const datosEquipo = datos.equipos.find(equipo => equipo.codigo_uci == this.codigoUCI);
            this.alinearCiclistas(datosEquipo);
            this.mostrarAlineacion();
        } catch (error) {
            const parrafo = document.createElement("p");
            parrafo.textContent = "Error al obtener la alineación: " + error.message;
            document.querySelector("main > section:last-child").appendChild(parrafo);
        }
    }

    alinearCiclistas(datosEquipo) {
        datosEquipo.corredores.forEach(corredor => {
            const ciclista = new Ciclista(corredor.dorsal, corredor.nacionalidad,
                corredor.nacionalidad_codigo, corredor.nombre, corredor.apellidos,
                corredor.fecha_nacimiento);
            this.alineacion.push(ciclista);
        });
    }

    mostrarAlineacion() {
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());

        const seccion = document.querySelector("main > section:last-child");

        this.alineacion.forEach(ciclista => {
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();
            articulo.appendChild(nombre);

            const icono = document.createElement("img");
            icono.src = "multimedia/ciclista-icono.png";
            icono.alt = "Icono de ciclista";
            icono.width = 128;
            icono.height = 128;
            articulo.appendChild(icono);

            const dorsal = document.createElement("p");
            dorsal.textContent = "Dorsal " + ciclista.getDorsal();
            articulo.appendChild(dorsal);

            const informacion = document.createElement("p");
            informacion.textContent = ciclista.getInformacionAdicional();
            articulo.appendChild(informacion);

            seccion.appendChild(articulo);
        });
    }
}

let equipo = new Equipo("Red Bull - BORA - Hansgrohe", "RBH", "Alemania");
equipo.rellenarAtributos();

const seccion = document.createElement("section");

const titulo = document.createElement("h3");
titulo.textContent = equipo.datosBasicos() + " – " + equipo.getPais();
seccion.appendChild(titulo);

seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

document.querySelector("main h2").insertAdjacentElement("afterend", seccion);

equipo.getPaginaWeb();

equipo.leerEquipo();
