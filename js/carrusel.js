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
            const ancho = Number(item.description.match(/width="(\d+)"/)[1]);
            const alto = Number(item.description.match(/height="(\d+)"/)[1]);
            const escala = 640 / Math.max(ancho, alto);

            this.fotografias.push({
                src: item.media.m.replace("_m.", "_z."),
                titulo: item.title,
                ancho: Math.round(ancho * escala),
                alto: Math.round(alto * escala)
            });
            if (i === this.maximo) {
                return false;
            }
        }.bind(this));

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
        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    cambiarFotografia() {
        this.actual++;
        if (this.actual > this.maximo) this.actual = 0;

        const fotografia = this.fotografias[this.actual];
        $("article h2 + img")
            .attr("src", fotografia.src)
            .attr("alt", "Fotografía de La Vuelta 2026 publicada en Flickr: " + fotografia.titulo)
            .attr("width", fotografia.ancho)
            .attr("height", fotografia.alto);
    }
}
