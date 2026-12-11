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

    getFotografia() {
        // Las fotografías se llaman corredor-apellidos.png (en minúsculas y sin espacios)
        return "multimedia/corredor-" + this.apellidos.toLowerCase().replaceAll(" ", "") + ".png";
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
        // Directores deportivos según la ficha del equipo en lavuelta.es
        this.director = "Enrico Poitschke / Sven Vanthourenhout";
        // Categoría según el Anexo I de la P8
        this.categoria = "UCI WorldTeam";
        // Ficha del equipo en la página web oficial de La Vuelta
        this.paginaWeb = "https://www.lavuelta.es/es/equipo/RBH/red-bull-bora-hansgrohe";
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
        enlace.textContent = this.paginaWeb;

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
            // Se filtra la información para quedarse solo con el equipo por su código UCI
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
        // Ciclistas ordenados ascendentemente según su dorsal
        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());

        // Sección "Alineación de corredores" del documento
        const seccion = document.querySelector("main > section:last-child");

        this.alineacion.forEach(ciclista => {
            const articulo = document.createElement("article");

            const nombre = document.createElement("h4");
            nombre.textContent = ciclista.getNombreCompleto();
            articulo.appendChild(nombre);

            const foto = document.createElement("img");
            foto.src = ciclista.getFotografia();
            foto.alt = "Fotografía de " + ciclista.getNombreCompleto();
            foto.width = 150;
            foto.height = 150;
            articulo.appendChild(foto);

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

// Crear sección
const seccion = document.createElement("section");

// Título con el nombre, el código UCI y el país
const titulo = document.createElement("h3");
titulo.textContent = equipo.datosBasicos() + " – " + equipo.getPais();
seccion.appendChild(titulo);

// Información secundaria (lista no ordenada)
seccion.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

// Insertar la sección a continuación del encabezado h2
document.querySelector("main h2").insertAdjacentElement("afterend", seccion);

// Enlace a la ficha del equipo en la sección añadida
equipo.getPaginaWeb();

// Alineación de ciclistas leída de lavuelta.json, después del enlace
equipo.leerEquipo();
