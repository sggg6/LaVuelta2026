// etapa.js
// Información de la etapa 15 de La Vuelta 2026 leída del archivo local etapaEsquema.xml con la API File de HTML5
// Version 1.0 20/11/2026 Samuel García García - UO307097

"use strict";

class Etapa {
    constructor() {
        // Selector de archivo del documento etapa.html
        this.entrada = document.getElementById("archivoXML");
        // Al elegir un archivo se lanza el evento change y se lee el archivo
        this.entrada.addEventListener("change", (evento) => this.cargarArchivo(evento.target.files));
    }

    cargarArchivo(archivos) {
        // Solamente se toma un archivo
        const archivo = archivos[0];
        if (archivo === undefined) return;

        const lector = new FileReader();
        lector.onload = function () {
            // La propiedad result contiene el texto del archivo cuando termina la lectura
            this.xml = lector.result;
            this.procesarXML();
        }.bind(this);
        lector.readAsText(archivo);
    }

    procesarXML() {
        // El texto leído se convierte en un documento XML (como en el ejemplo 125 de la API File)
        const analizador = new DOMParser();
        this.datos = analizador.parseFromString(this.xml, "application/xml");

        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        // Mapa dinámico con el recorrido de etapa.kml, debajo de la altimetría
        const cargadorKML = new CargadorKML();
        cargadorKML.leerArchivoKML();

        this.limpiarSelector();
    }

    actualizarTitulo() {
        const numero = $("numero", this.datos).text();
        const salida = $("salida lugar", this.datos).text();
        const meta = $("meta lugar", this.datos).text();
        const fecha = this.formatearFecha($("fecha", this.datos).text());
        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    generarInformacionGeneral() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Longitud: " + $("longitud", this.datos).text()
            + " " + $("longitud", this.datos).attr("unidades")));
        lista.append($("<li></li>").text("Desnivel: " + $("desnivel", this.datos).text()
            + " " + $("desnivel", this.datos).attr("unidades")));
        lista.append($("<li></li>").text("Tiempo del ganador: "
            + this.formatearDuracion($("tiempoGanador", this.datos).text())));
        lista.append($("<li></li>").text("Coordenadas de la salida: " + this.getCoordenadas("salida")));
        lista.append($("<li></li>").text("Coordenadas de la meta: " + this.getCoordenadas("meta")));
        seccion.append(lista);

        // Referencias: los enlaces se abren en una pestaña nueva
        seccion.append($("<h4></h4>").text("Referencias"));
        const referencias = $("<ul></ul>");
        $("referencia", this.datos).each(function () {
            const url = $(this).text();
            // Texto del enlace: dominio y última parte de la ruta (la URL completa no cabe en los móviles)
            const partes = url.split("/");
            const pagina = partes.pop().split("_").join(" ");
            const enlace = $("<a></a>")
                .attr("href", url)
                .attr("target", "_blank")
                .attr("rel", "noopener noreferrer")
                .attr("title", url)
                .text(partes[2] + ": " + pagina + " (se abre en una pestaña nueva)");
            referencias.append($("<li></li>").append(enlace));
        });
        seccion.append(referencias);

        $("main").append(seccion);
    }

    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        seccion.append($("<h4></h4>").text("Clasificación de la etapa"));
        seccion.append(this.crearListaClasificados("clasificacionEtapa clasificado"));

        seccion.append($("<h4></h4>").text("Clasificación general"));
        seccion.append(this.crearListaClasificados("clasificacionGeneral clasificado"));

        seccion.append($("<h4></h4>").text("Clasificación general por equipos"));
        seccion.append(this.crearListaClasificados("clasificacionEquipos equipoClasificado"));

        $("main").append(seccion);
    }

    crearListaClasificados(selector) {
        const lista = $("<ol></ol>");
        $(selector, this.datos).each(function (i, clasificado) {
            // Corredor y equipo, o solo el equipo en la clasificación por equipos
            let texto = $("equipo", clasificado).text();
            if ($("corredor", clasificado).length > 0) {
                texto = $("corredor", clasificado).text() + " (" + texto + ")";
            }
            // El primero tiene el tiempo y el resto la diferencia con él
            if ($("tiempo", clasificado).length > 0) {
                texto += ": " + this.formatearDuracion($("tiempo", clasificado).text());
            } else {
                texto += ": a " + this.formatearDuracion($("diferencia", clasificado).text());
            }
            lista.append($("<li></li>").text(texto));
        }.bind(this));
        return lista;
    }

    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));
        const etapa = "etapa " + $("numero", this.datos).text() + " (" + $("nombre", this.datos).first().text() + ")";

        $("fotografia", this.datos).each(function (i) {
            seccion.append($("<img />")
                .attr("src", $(this).text())
                .attr("alt", "Fotografía " + (i + 1) + " de la " + etapa));
        });

        $("video", this.datos).each(function (i, video) {
            const elemento = $("<video></video>").attr("controls", "controls");
            elemento.append($("<source />")
                .attr("src", $(video).text())
                .attr("type", this.getTipoMultimedia("video", $(video).text())));
            seccion.append(elemento);
        }.bind(this));

        $("podcast", this.datos).each(function (i, podcast) {
            const elemento = $("<audio></audio>").attr("controls", "controls");
            elemento.append($("<source />")
                .attr("src", $(podcast).text())
                .attr("type", this.getTipoMultimedia("audio", $(podcast).text())));
            seccion.append(elemento);
        }.bind(this));

        $("main").append(seccion);
    }

    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append($("<img />")
            .attr("src", "xml/altimetria.svg")
            .attr("alt", "Gráfico de altimetría de la etapa " + $("numero", this.datos).text()
                + ": altitud en metros a lo largo de los kilómetros del recorrido")
            .attr("width", 640)
            .attr("height", 384));
        $("main").append(seccion);
    }

    limpiarSelector() {
        // Ya no hacen falta los controles de lectura del archivo
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
    }

    getCoordenadas(lugar) {
        return "latitud " + $(lugar + " latitud", this.datos).text() + "°, longitud "
            + $(lugar + " longitudGeo", this.datos).text() + "°, altitud "
            + $(lugar + " altitud", this.datos).text() + " " + $(lugar + " altitud", this.datos).attr("unidades");
    }

    getTipoMultimedia(tipo, archivo) {
        // Tipo MIME a partir de la extensión del archivo (video/webm, audio/ogg…)
        let extension = archivo.split(".").pop();
        if (extension === "mp3") extension = "mpeg";
        return tipo + "/" + extension;
    }

    formatearFecha(fecha) {
        // De AAAA-MM-DD (xs:date) a DD/MM/AAAA
        const partes = fecha.split("-");
        return partes[2] + "/" + partes[1] + "/" + partes[0];
    }

    formatearDuracion(duracion) {
        // De xs:duration (PT2H35M, PT2M6S, PT0S…) a texto: 2 h 35 min, 2 min 6 s, 0 s
        const texto = duracion.replace("PT", "").replace("H", " h ").replace("M", " min ").replace("S", " s");
        return $.trim(texto);
    }
}

class CargadorKML {
    constructor() {
        // Ruta del archivo KML de la etapa dentro del proyecto
        this.ruta_kml = "xml/etapa.kml";
    }

    async leerArchivoKML() {
        try {
            // fetch() devuelve una promesa que se resuelve con un objeto Response
            const respuesta = await fetch(this.ruta_kml);
            if (!respuesta.ok) throw new Error("No se ha podido leer " + this.ruta_kml);
            this.xml = await respuesta.text();
            this.procesarArchivoKML();
            this.insertarCapaKML();
        } catch (error) {
            $("main").append($("<h3></h3>").text("Mapa dinámico"));
            $("main").append($("<p></p>").text("No se ha podido mostrar el mapa dinámico de la etapa (" + error.message + ")."));
        }
    }

    procesarArchivoKML() {
        // El KML es XML: se convierte en documento con DOMParser y se recorre con jQuery
        const analizador = new DOMParser();
        const documento = analizador.parseFromString(this.xml, "application/xml");

        // Todos los puntos del recorrido (LineString), en el orden de la etapa: "longitud,latitud,altitud"
        this.puntos_kml = [];
        const lineas = $("LineString coordinates", documento).text().split("\n");
        for (const linea of lineas) {
            const punto = $.trim(linea);
            if (punto !== "") {
                const valores = punto.split(",");
                this.puntos_kml.push([Number(valores[1]), Number(valores[0])]);
            }
        }

        // Punto de salida: el primer Placemark del archivo
        const salida = $.trim($("Point coordinates", documento).first().text()).split(",");
        this.salida = [Number(salida[1]), Number(salida[0])];
        this.nombreSalida = $("Placemark name", documento).first().text();
    }

    insertarCapaKML() {
        $("main").append($("<h3></h3>").text("Mapa dinámico"));
        // Bloque anónimo div: no hay un elemento de HTML más adecuado para el mapa
        const contenedor = document.createElement("div");
        $("main").append(contenedor);

        // Mapa centrado en la salida con un zoom que permite ver todo el recorrido
        const mapa = L.map(contenedor).setView(this.salida, 9);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"http://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        // Marcador en el punto de salida
        L.marker(this.salida).addTo(mapa).bindPopup(this.nombreSalida);

        // Recorrido de la etapa: línea que une todos los puntos del KML
        L.polyline(this.puntos_kml, { color: "red", weight: 4 }).addTo(mapa);
    }
}

const etapa = new Etapa();
