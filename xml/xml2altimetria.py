# xml2altimetria.py
# -*- coding: utf-8 -*-
"""
Genera el archivo altimetria.svg (perfil altimétrico de la etapa) a partir de etapaEsquema.xml
- Polilínea cerrada y rellena de rojo con los puntos (distancia, altitud) de la etapa
- Ejes con escala horizontal (km) y vertical (m)
- Nombres de la salida, la meta, los hitos y los puntos con nombre en texto vertical
- Iconos de los hitos (puerto con su categoría, sprint y bonificación)
- Desnivel positivo en horizontal debajo del perfil
Se usan obligatoriamente expresiones XPath para obtener los datos del XML.
Programa totalmente orientado a objetos.
@version 1.0 Octubre/2026
"""
import xml.etree.ElementTree as ET


class Svg(object):
    """
    Genera archivos SVG con líneas, polilíneas y texto (basado en 02030-SVG.py)
    """
    def __init__(self, ancho, alto):
        """
        Crea el elemento raíz, el espacio de nombres y la versión
        """
        self.raiz = ET.Element('svg', xmlns="http://www.w3.org/2000/svg", version="2.0",
                               width=str(ancho), height=str(alto))

    def addRect(self, x, y, width, height, fill, strokeWidth, stroke):
        ET.SubElement(self.raiz, 'rect',
                      {'x': x, 'y': y, 'width': width, 'height': height,
                       'fill': fill, 'stroke-width': strokeWidth, 'stroke': stroke})

    def addLine(self, x1, y1, x2, y2, stroke, strokeWidth):
        ET.SubElement(self.raiz, 'line',
                      {'x1': x1, 'y1': y1, 'x2': x2, 'y2': y2,
                       'stroke': stroke, 'stroke-width': strokeWidth})

    def addPolyline(self, points, stroke, strokeWidth, fill):
        ET.SubElement(self.raiz, 'polyline',
                      {'points': points, 'stroke': stroke,
                       'stroke-width': strokeWidth, 'fill': fill})

    def addCircle(self, cx, cy, r, fill):
        ET.SubElement(self.raiz, 'circle', {'cx': cx, 'cy': cy, 'r': r, 'fill': fill})

    def addText(self, texto, x, y, fontFamily, fontSize, style):
        ET.SubElement(self.raiz, 'text',
                      {'x': x, 'y': y, 'font-family': fontFamily,
                       'font-size': fontSize, 'style': style}).text = texto

    def escribir(self, nombreArchivoSVG):
        """
        Escribe el archivo SVG con declaración y codificación
        """
        arbol = ET.ElementTree(self.raiz)
        ET.indent(arbol)
        arbol.write(nombreArchivoSVG, encoding='utf-8', xml_declaration=True)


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
        return nodo.find(expresion.replace('u:', self.ns)).text.strip()

    def nombre(self, nodo, porDefecto):
        hijos = nodo.findall('./' + self.ns + 'nombre')
        if len(hijos) > 0:
            return hijos[0].text.strip()
        return porDefecto

    def perfil(self):
        """
        Devuelve una lista de (distancia km, altitud m, nombre) ordenada por distancia:
        salida, hitos, puntos y meta
        """
        salida = self.xpath('./u:salida')[0]
        meta = self.xpath('./u:meta')[0]
        longitud = float(self.xpath('./u:longitud')[0].text)

        datos = [(0.0, float(self.texto(salida, './u:coordenadas/u:altitud')),
                  self.texto(salida, './u:lugar'))]
        for nodo in self.xpath('./u:hitos/u:hito') + self.xpath('./u:puntos/u:punto'):
            datos.append((float(self.texto(nodo, './u:distancia')),
                          float(self.texto(nodo, './u:coordenadas/u:altitud')),
                          self.nombre(nodo, '')))
        datos.append((longitud, float(self.texto(meta, './u:coordenadas/u:altitud')),
                      self.texto(meta, './u:lugar')))
        datos.sort(key=lambda d: d[0])
        return datos

    def hitos(self):
        """
        Devuelve una lista de (distancia km, altitud m, tipo, categoria) de los hitos de la etapa
        """
        datos = []
        for hito in self.xpath('./u:hitos/u:hito'):
            datos.append((float(self.texto(hito, './u:distancia')),
                          float(self.texto(hito, './u:coordenadas/u:altitud')),
                          hito.get('tipo'), hito.get('categoria', '')))
        return datos

    def desnivel(self):
        nodo = self.xpath('./u:desnivel')[0]
        return nodo.text.strip() + ' ' + nodo.get('unidades')

    def titulo(self):
        return ('Etapa ' + self.xpath('./u:numero')[0].text + ': ' +
                self.xpath('./u:nombre')[0].text + ' (' +
                self.xpath('./u:longitud')[0].text + ' km)')


class Xml2Altimetria(object):
    """
    Genera altimetria.svg a partir de etapaEsquema.xml
    """
    def __init__(self, archivoXML, archivoSVG):
        self.archivoXML = archivoXML
        self.archivoSVG = archivoSVG
        self.ancho = 1000
        self.alto = 600
        self.margenIzq = 80
        self.margenDer = 40
        self.margenSup = 180   # espacio para los nombres en vertical
        self.margenInf = 60
        self.altMax = 1000     # metros representados en el eje vertical

    def x(self, km, kmTotal):
        anchoUtil = self.ancho - self.margenIzq - self.margenDer
        return self.margenIzq + km * anchoUtil / kmTotal

    def y(self, metros):
        altoUtil = self.alto - self.margenSup - self.margenInf
        return self.alto - self.margenInf - metros * altoUtil / self.altMax

    def ejecutar(self):
        etapa = Etapa(self.archivoXML)
        perfil = etapa.perfil()
        kmTotal = perfil[-1][0]
        suelo = self.y(0)

        svg = Svg(self.ancho, self.alto)
        svg.addRect('0', '0', str(self.ancho), str(self.alto), 'white', '0', 'white')
        svg.addText(etapa.titulo(), str(self.margenIzq), '30', 'Verdana', '20', 'font-weight: bold')

        puntos = '{},{} '.format(self.x(0, kmTotal), suelo)
        for km, alt, nombre in perfil:
            puntos += '{:.1f},{:.1f} '.format(self.x(km, kmTotal), self.y(alt))
        puntos += '{},{} {},{}'.format(self.x(kmTotal, kmTotal), suelo, self.x(0, kmTotal), suelo)
        svg.addPolyline(puntos, 'darkred', '2', 'red')

        for metros in range(0, self.altMax + 1, 200):
            yy = '{:.1f}'.format(self.y(metros))
            svg.addLine(str(self.margenIzq), yy, str(self.ancho - self.margenDer), yy, 'lightgray', '1')
            svg.addText(str(metros) + ' m', '20', yy, 'Verdana', '12', 'none')

        for km in range(0, int(kmTotal) + 1, 10):
            xx = '{:.1f}'.format(self.x(km, kmTotal))
            svg.addLine(xx, str(suelo), xx, str(suelo + 6), 'black', '1')
            svg.addText(str(km), xx, str(suelo + 22), 'Verdana', '12', 'text-anchor: middle')
        svg.addText('km', str(self.ancho - self.margenDer), str(suelo + 45), 'Verdana', '12', 'none')

        svg.addLine(str(self.margenIzq), str(suelo), str(self.ancho - self.margenDer), str(suelo), 'black', '2')
        svg.addLine(str(self.margenIzq), str(suelo), str(self.margenIzq), str(self.margenSup - 10), 'black', '2')

        for km, alt, nombre in perfil:
            if nombre != '':
                xx = '{:.1f}'.format(self.x(km, kmTotal))
                yy = '{:.1f}'.format(self.y(alt))
                svg.addCircle(xx, yy, '4', 'black')
                xTexto = max(self.x(km, kmTotal), self.margenIzq + 10)
                svg.addText(nombre + ' (' + str(int(alt)) + ' m)', '{:.1f}'.format(xTexto), '{:.1f}'.format(self.y(alt) - 10),
                            'Verdana', '12',
                            'writing-mode: tb; glyph-orientation-vertical: 0; text-anchor: end')

        for km, alt, tipo, categoria in etapa.hitos():
            self.iconosHito(svg, self.x(km, kmTotal), tipo, categoria)

        svg.addText('Desnivel positivo: ' + etapa.desnivel(), str(self.ancho / 2), str(self.alto - 10),
                    'Verdana', '14', 'font-weight: bold; text-anchor: middle')

        svg.escribir(self.archivoSVG)

    def iconosHito(self, svg, x, tipo, categoria):
        """
        Dibuja los iconos de un hito, uno debajo de otro:
        - Puerto: triángulo verde con la categoría (1, 2, 3 o E de especial)
        - Sprint intermedio: rectángulo azul con el texto SP
        - Bonificado (puerto o sprint): rectángulo amarillo con el texto B
        """
        y = 45
        if tipo == 'puerto':
            numeros = {'primera': '1', 'segunda': '2', 'tercera': '3', 'especial': 'E'}
            svg.addPolyline('{:.1f},{} {:.1f},{} {:.1f},{} {:.1f},{}'.format(
                                x - 11, y + 20, x, y, x + 11, y + 20, x - 11, y + 20),
                            'darkgreen', '1', 'green')
            svg.addText(numeros.get(categoria, ''), '{:.1f}'.format(x), str(y + 18),
                        'Verdana', '11', 'fill: white; font-weight: bold; text-anchor: middle')
            y += 25
        if tipo == 'sprint-intermedio' or tipo == 'sprint-bonificado':
            svg.addRect('{:.1f}'.format(x - 12), str(y), '24', '20', 'blue', '1', 'navy')
            svg.addText('SP', '{:.1f}'.format(x), str(y + 15),
                        'Verdana', '11', 'fill: white; font-weight: bold; text-anchor: middle')
            y += 25
        if categoria == 'bonificado' or tipo == 'sprint-bonificado':
            svg.addRect('{:.1f}'.format(x - 12), str(y), '24', '20', 'gold', '1', 'black')
            svg.addText('B', '{:.1f}'.format(x), str(y + 15),
                        'Verdana', '11', 'font-weight: bold; text-anchor: middle')
        print('Creado el archivo: ', self.archivoSVG)


if __name__ == "__main__":
    Xml2Altimetria('etapaEsquema.xml', 'altimetria.svg').ejecutar()
