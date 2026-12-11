// carrusel.js
// Carrusel de fotografías de La Vuelta 2026 obtenidas del servicio web de Flickr con jQuery
// Version 1.0 13/11/2026 Samuel García García - UO307097

"use strict";

class Carrusel {
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;
        this.maximo = 4;
    }

    getFotografias() {
        // Fotos públicas de Flickr con la etiqueta buscada, en formato JSON
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";
        $.ajax({
            dataType: "json",
            url: flickrAPI,
            method: "GET",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: function (datos) {
                // Objeto JSON devuelto por el servicio web
                this.datos = datos;
                this.procesarJSONFotografias();
                this.mostrarFotografias();
            }.bind(this),
            error: function () {
                const articulo = $("<article></article>");
                articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
                articulo.append($("<p></p>").text("No se han podido obtener las fotografías de Flickr."));
                $("main > h2").after(articulo);
            }
        });
    }

    procesarJSONFotografias() {
        this.fotografias = [];
        $.each(this.datos.items, function (i, item) {
            // Dimensiones de la foto pequeña (sufijo _m) que vienen en la descripción
            const ancho = Number(item.description.match(/width="(\d+)"/)[1]);
            const alto = Number(item.description.match(/height="(\d+)"/)[1]);
            const escala = 640 / Math.max(ancho, alto);

            this.fotografias.push({
                // Sufijo _z: 640 píxeles en el borde más grande
                src: item.media.m.replace("_m.", "_z."),
                titulo: item.title,
                ancho: Math.round(ancho * escala),
                alto: Math.round(alto * escala)
            });
            // Se extraen 5 fotografías (de la 0 a la 4)
            if (i === this.maximo) {
                return false;
            }
        }.bind(this));

        // Si Flickr devuelve menos de 5 fotografías, el carrusel recorre las que haya
        if (this.fotografias.length - 1 < this.maximo) this.maximo = this.fotografias.length - 1;
    }

    mostrarFotografias() {
        const fotografia = this.fotografias[this.actual];

        const articulo = $("<article></article>");
        articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img />")
            .attr("src", fotografia.src)
            .attr("alt", "Fotografía de La Vuelta 2026 publicada en Flickr: " + fotografia.titulo)
            .attr("width", fotografia.ancho)
            .attr("height", fotografia.alto));
        // El carrusel va justo después del encabezado de main, antes de las noticias
        $("main > h2").after(articulo);

        // Cambio de fotografía cada 3 segundos
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual++;
        // Tras la quinta fotografía se vuelve a empezar por la primera
        if (this.actual > this.maximo) this.actual = 0;

        const fotografia = this.fotografias[this.actual];
        $("article h2 + img")
            .attr("src", fotografia.src)
            .attr("alt", "Fotografía de La Vuelta 2026 publicada en Flickr: " + fotografia.titulo)
            .attr("width", fotografia.ancho)
            .attr("height", fotografia.alto);
    }
}
