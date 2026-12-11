// noticias.js
// Noticias de La Vuelta 2026 y del equipo Red Bull - BORA - Hansgrohe obtenidas del servicio web TheNewsApi con fetch()
// Version 1.0 20/11/2026 Samuel García García - UO307097

"use strict";

class Noticias {
    constructor(busqueda) {
        // Término de búsqueda de la llamada a TheNewsApi
        this.busqueda = busqueda;
        // Parte fija de la URL del método "All News" de TheNewsApi
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiToken = "bnogeNqiRMUmsnY9cW69O8BarvgTfSqdqxGfAp8X";
    }

    async buscar() {
        const url = this.url + "?api_token=" + this.apiToken
            + "&search=" + encodeURIComponent(this.busqueda) + "&language=es";
        try {
            // fetch() devuelve una promesa que se resuelve con un objeto Response
            const respuesta = await fetch(url);
            if (!respuesta.ok) throw new Error("TheNewsApi ha respondido con el código " + respuesta.status);
            // Objeto JSON devuelto por el servicio web
            this.datos = await respuesta.json();
            this.procesarInformacion();
            this.mostrarNoticias();
        } catch (error) {
            this.mostrarError(error.message);
        }
    }

    procesarInformacion() {
        // Cada noticia del array data: titular, entradilla y enlace a la fuente
        this.noticias = [];
        for (const i in this.datos.data) {
            this.noticias.push({
                titular: this.datos.data[i].title,
                entradilla: this.datos.data[i].description,
                enlace: this.datos.data[i].url,
                fuente: this.datos.data[i].source
            });
        }
    }

    mostrarNoticias() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias sobre La Vuelta 2026 y el equipo Red Bull - BORA - Hansgrohe."));
        }

        for (const noticia of this.noticias) {
            const articulo = $("<article></article>");
            articulo.append($("<h4></h4>").text(noticia.titular));
            articulo.append($("<p></p>").text(noticia.entradilla));
            const enlace = $("<a></a>")
                .attr("href", noticia.enlace)
                .attr("title", "Noticia completa en " + noticia.fuente)
                .text("Leer la noticia en " + noticia.fuente);
            articulo.append($("<p></p>").append(enlace));
            seccion.append(articulo);
        }

        // La sección va al final de main, después del carrusel de imágenes
        $("main").append(seccion);
    }

    mostrarError(mensaje) {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));
        seccion.append($("<p></p>").text("No se han podido obtener las noticias de TheNewsApi (" + mensaje + ")."));
        $("main").append(seccion);
    }
}

const noticias = new Noticias("\"La Vuelta\" | \"Vuelta a España\" | \"Red Bull BORA\"");
noticias.buscar();
