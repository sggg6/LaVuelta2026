# xml2kml.py
# -*- coding: utf-8 -*-
"""
Genera el archivo etapa.kml (planimetría de la etapa) a partir de etapaEsquema.xml
- Salida y meta en rojo
- Puertos de montaña en verde
- Sprints intermedios en azul
- Puntos anónimos en amarillo
- Recorrido de la etapa como una línea
Se usan obligatoriamente expresiones XPath para obtener los datos del XML.
Programa totalmente orientado a objetos.
@version 1.0 Octubre/2026
"""
import xml.etree.ElementTree as ET


class Kml(object):
    """
    Genera archivo KML con puntos y líneas (basado en 02020-KML.py)
    """
    def __init__(self, nombre):
        """
        Crea el elemento raíz, el espacio de nombres y los estilos de colores
        Colores KML en formato aabbggrr
        """
        self.raiz = ET.Element('kml', xmlns="http://www.opengis.net/kml/2.2")
        self.doc = ET.SubElement(self.raiz, 'Document')
        ET.SubElement(self.doc, 'name').text = nombre
        self.addEstilo('rojo', 'ff0000ff')
        self.addEstilo('verde', 'ff00ff00')
        self.addEstilo('azul', 'ffff0000')
        self.addEstilo('amarillo', 'ff00ffff')

    def addEstilo(self, id, color):
        """
        Añade un estilo <Style> con color para los puntos y las líneas
        """
        estilo = ET.SubElement(self.doc, 'Style', id=id)
        icono = ET.SubElement(estilo, 'IconStyle')
        ET.SubElement(icono, 'color').text = color
        imagen = ET.SubElement(icono, 'Icon')
        ET.SubElement(imagen, 'href').text = 'https://maps.google.com/mapfiles/kml/pushpin/wht-pushpin.png'
        linea = ET.SubElement(estilo, 'LineStyle')
        ET.SubElement(linea, 'color').text = color
        ET.SubElement(linea, 'width').text = '5'

    def addPlacemark(self, nombre, descripcion, long, lat, alt, modoAltitud, estilo):
        """
        Añade un elemento <Placemark> con puntos <Point>
        """
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'description').text = descripcion
        ET.SubElement(pm, 'styleUrl').text = '#' + estilo
        punto = ET.SubElement(pm, 'Point')
        ET.SubElement(punto, 'altitudeMode').text = modoAltitud
        ET.SubElement(punto, 'coordinates').text = '{},{},{}'.format(long, lat, alt)

    def addLineString(self, nombre, extrude, tesela, listaCoordenadas, modoAltitud, estilo):
        """
        Añade un elemento <Placemark> con líneas <LineString>
        """
        pm = ET.SubElement(self.doc, 'Placemark')
        ET.SubElement(pm, 'name').text = nombre
        ET.SubElement(pm, 'styleUrl').text = '#' + estilo
        ls = ET.SubElement(pm, 'LineString')
        ET.SubElement(ls, 'extrude').text = extrude
        ET.SubElement(ls, 'tessellate').text = tesela
        ET.SubElement(ls, 'altitudeMode').text = modoAltitud
        ET.SubElement(ls, 'coordinates').text = listaCoordenadas

    def escribir(self, nombreArchivoKML):
        """
        Escribe el archivo KML con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoKML, encoding='utf-8', xml_declaration=True)


class Etapa(object):
    """
    Lee el archivo XML de la etapa y obtiene sus datos con expresiones XPath
    """
    def __init__(self, archivoXML):
        """
        Lee el archivo XML y genera en memoria el árbol DOM
        """
        self.ns = '{http://www.uniovi.es}'  # prefijo de los elementos del XML esquema
        try:
            self.arbol = ET.parse(archivoXML)
        except IOError:
            print('No se encuentra el archivo ', archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando en el archivo XML = ", archivoXML)
            exit()
        self.raiz = self.arbol.getroot()

    def xpath(self, expresion):
        """
        Sustituye 'u:' por el prefijo del espacio de nombres y evalúa la expresión XPath
        """
        return self.raiz.findall(expresion.replace('u:', self.ns))

    def texto(self, nodo, expresion):
        """
        Devuelve el texto del nodo obtenido con una expresión XPath relativa
        """
        return nodo.find(expresion.replace('u:', self.ns)).text.strip()

    def coordenadas(self, nodo):
        """
        Devuelve (longitud, latitud, altitud) de un nodo que tenga <coordenadas>
        """
        long = self.texto(nodo, './u:coordenadas/u:longitudGeo')
        lat = self.texto(nodo, './u:coordenadas/u:latitud')
        alt = self.texto(nodo, './u:coordenadas/u:altitud')
        return long, lat, alt

    def nombre(self):
        return self.xpath('./u:nombre')[0].text.strip()

    def numero(self):
        return self.xpath('./u:numero')[0].text.strip()

    def salida(self):
        return self.xpath('./u:salida')[0]

    def meta(self):
        return self.xpath('./u:meta')[0]

    def puertos(self):
        return self.xpath('./u:hitos/u:hito[@tipo="puerto"]')

    def sprints(self):
        return (self.xpath('./u:hitos/u:hito[@tipo="sprint-intermedio"]') +
                self.xpath('./u:hitos/u:hito[@tipo="sprint-bonificado"]'))

    def puntos(self):
        return self.xpath('./u:puntos/u:punto')

    def distancia(self, nodo):
        return float(self.texto(nodo, './u:distancia'))

    def nombreOpcional(self, nodo, porDefecto):
        """
        Devuelve el nombre del nodo si lo tiene (en los puntos es opcional)
        """
        hijos = nodo.findall('./' + self.ns + 'nombre')
        if len(hijos) > 0:
            return hijos[0].text.strip()
        return porDefecto


class Xml2Kml(object):
    """
    Genera etapa.kml a partir de etapaEsquema.xml
    """
    def __init__(self, archivoXML, archivoKML):
        self.archivoXML = archivoXML
        self.archivoKML = archivoKML

    def puntoMapa(self, kml, etapa, nodo, nombre, descripcion, estilo):
        """
        Añade un punto al KML con las coordenadas del nodo
        """
        long, lat, alt = etapa.coordenadas(nodo)
        kml.addPlacemark(nombre, descripcion, long, lat, alt, 'clampToGround', estilo)

    def ejecutar(self):
        etapa = Etapa(self.archivoXML)
        kml = Kml('Etapa ' + etapa.numero() + ': ' + etapa.nombre())

        salida = etapa.salida()
        meta = etapa.meta()
        self.puntoMapa(kml, etapa, salida, 'Salida: ' + etapa.texto(salida, './u:lugar'), 'Salida de la etapa', 'rojo')
        self.puntoMapa(kml, etapa, meta, 'Meta: ' + etapa.texto(meta, './u:lugar'), 'Meta de la etapa', 'rojo')

        for hito in etapa.puertos():
            self.puntoMapa(kml, etapa, hito, etapa.texto(hito, './u:nombre'),
                           'Puerto de ' + hito.get('categoria', '') + ' categoría. Km ' + str(etapa.distancia(hito)),
                           'verde')

        for hito in etapa.sprints():
            descripcion = 'Sprint'
            if hito.get('categoria') == 'bonificado':
                descripcion = 'Sprint bonificado'
            self.puntoMapa(kml, etapa, hito, etapa.texto(hito, './u:nombre'),
                           descripcion + '. Km ' + str(etapa.distancia(hito)), 'azul')

        for punto in etapa.puntos()[:30]:
            nombre = etapa.nombreOpcional(punto, 'Punto')
            self.puntoMapa(kml, etapa, punto, nombre, 'Km ' + str(etapa.distancia(punto)), 'amarillo')

        intermedios = etapa.xpath('./u:hitos/u:hito') + etapa.xpath('./u:puntos/u:punto')
        intermedios.sort(key=etapa.distancia)
        recorrido = [salida] + intermedios + [meta]
        coordenadas = '\n'
        for nodo in recorrido:
            long, lat, alt = etapa.coordenadas(nodo)
            coordenadas += '{},{},{}\n'.format(long, lat, alt)
        kml.addLineString('Recorrido', '1', '1', coordenadas, 'clampToGround', 'rojo')

        kml.escribir(self.archivoKML)
        print('Creado el archivo: ', self.archivoKML)


if __name__ == "__main__":
    Xml2Kml('etapaEsquema.xml', 'etapa.kml').ejecutar()
