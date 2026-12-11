// ciudad.js
// Información de la ciudad de salida de la etapa 15 de La Vuelta 2026 (Palma del Río)
// Samuel García García - UO307097
"use strict";

class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        // Servicio web de meteorología OpenWeatherMap (respuesta en XML)
        this.apikey = "12df59d3b06992c7c046918cdc0a328d";
        this.tipo = "&mode=xml";
        this.unidades = "&units=metric";
        this.idioma = "&lang=es";
    }

    rellenarAtributos() {
        this.poblacion = 20438;
        this.latitud = 37.6949622;
        this.longitud = -5.2804262;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return "<ul>"
            + "<li>Gentilicio: " + this.gentilicio + "</li>"
            + "<li>Población: " + this.poblacion + " habitantes (INE, 2025)</li>"
            + "</ul>";
    }

    escribeCoordenadas() {
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del centro de la ciudad: latitud "
            + this.latitud + "°, longitud " + this.longitud + "°";
        document.querySelector("main section").appendChild(parrafo);
    }

    getMeteorologia() {
        // Tiempo actual en la salida de la etapa (Palma del Río) a partir de sus coordenadas
        const url = "https://api.openweathermap.org/data/2.5/weather?lat=" + this.latitud
            + "&lon=" + this.longitud + this.tipo + this.unidades + this.idioma + "&APPID=" + this.apikey;
        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: function (datos) {
                // Objeto XML devuelto por el servicio web
                this.datos = datos;
                this.procesarXML();
                this.mostrarMeteorologia();
            }.bind(this),
            error: function () {
                const seccion = $("<section></section>");
                seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + this.getFechaHoy() + ")"));
                seccion.append($("<p></p>").text("No se ha podido obtener la información meteorológica de OpenWeatherMap."));
                $("main").append(seccion);
            }.bind(this)
        });
    }

    procesarXML() {
        // Las horas del XML están en UTC: se pasan a la hora local como en el ejemplo 87
        const minutosZonaHoraria = new Date().getTimezoneOffset();
        const amanecer = $("sun", this.datos).attr("rise");
        const amanecerMiliSeg1970 = Date.parse(amanecer) - minutosZonaHoraria * 60 * 1000;
        const oscurecer = $("sun", this.datos).attr("set");
        const oscurecerMiliSeg1970 = Date.parse(oscurecer) - minutosZonaHoraria * 60 * 1000;

        this.meteorologia = {
            temperatura: $("temperature", this.datos).attr("value"),
            sensacionTermica: $("feels_like", this.datos).attr("value"),
            humedad: $("humidity", this.datos).attr("value"),
            humedadUnidad: $("humidity", this.datos).attr("unit"),
            presion: $("pressure", this.datos).attr("value"),
            presionUnidad: $("pressure", this.datos).attr("unit"),
            velocidadViento: $("speed", this.datos).attr("value"),
            direccionViento: $("direction", this.datos).attr("value"),
            codigoViento: $("direction", this.datos).attr("code"),
            amanecer: (new Date(amanecerMiliSeg1970)).toLocaleTimeString("es-ES"),
            oscurecer: (new Date(oscurecerMiliSeg1970)).toLocaleTimeString("es-ES"),
            descripcion: $("weather", this.datos).attr("value"),
            // Nombre del icono de las condiciones actuales (por ejemplo, 01d)
            icono: $("weather", this.datos).attr("icon")
        };
    }

    mostrarMeteorologia() {
        const m = this.meteorologia;
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + this.getFechaHoy() + ")"));

        // Icono del tiempo: URL de los iconos según la documentación de OpenWeatherMap
        seccion.append($("<img />")
            .attr("src", "https://openweathermap.org/img/wn/" + m.icono + "@2x.png")
            .attr("alt", "Icono del tiempo en " + this.nombre + ": " + m.descripcion)
            .attr("width", 100)
            .attr("height", 100));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Temperatura: " + m.temperatura + " °C"));
        lista.append($("<li></li>").text("Sensación térmica: " + m.sensacionTermica + " °C"));
        lista.append($("<li></li>").text("Humedad: " + m.humedad + " " + m.humedadUnidad));
        lista.append($("<li></li>").text("Presión atmosférica: " + m.presion + " " + m.presionUnidad));
        lista.append($("<li></li>").text("Velocidad del viento: " + m.velocidadViento + " m/s"));
        lista.append($("<li></li>").text("Dirección del viento: " + m.direccionViento + "° (" + m.codigoViento + ")"));
        lista.append($("<li></li>").text("Salida del sol: " + m.amanecer));
        lista.append($("<li></li>").text("Puesta del sol: " + m.oscurecer));
        seccion.append(lista);

        $("main").append(seccion);
    }

    getFechaHoy() {
        // Fecha actual en formato dd/MM/YYYY (como en el ejemplo del reloj de los apuntes)
        const hoy = new Date();
        return this.ajustaCero(hoy.getDate()) + "/" + this.ajustaCero(hoy.getMonth() + 1) + "/" + hoy.getFullYear();
    }

    ajustaCero(numero) {
        if (numero < 10) return "0" + numero;
        return "" + numero;
    }
}

const ciudad = new Ciudad("Palma del Río", "España", "palmeño / palmeña");
ciudad.rellenarAtributos();

const seccion = document.createElement("section");
const encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccion.appendChild(encabezado);
seccion.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

document.querySelector("main h2").insertAdjacentElement("afterend", seccion);

ciudad.escribeCoordenadas();

// Tiempo meteorológico actual en la salida de la etapa
ciudad.getMeteorologia();
