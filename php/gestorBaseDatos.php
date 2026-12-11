<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 *
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez
 * v2 - B. Cristina Pelayo García-Bustelo
 * v3 - 11/12/2026 Samuel García García (UO307097): atributos y métodos completados
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión: servidor, usuario, contraseña y nombre de la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        /* Base de datos lavuelta2026 en el servidor local con el usuario creado en phpMyAdmin */
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";

        /* MySQLi informa de los errores lanzando excepciones mysqli_sql_exception */
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    }

    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        /* Corregido: faltaba la barra entre __DIR__ y el nombre de la carpeta */
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta en el servidor todas las sentencias SQL de un script (separadas por ;) */
    private function ejecutarScriptSQL(mysqli $conexion, string $script): void
    {
        /* multi_query envía el script completo y next_result avanza a la sentencia siguiente */
        $conexion->multi_query($script);
        while ($conexion->more_results()) {
            $conexion->next_result();
        }
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptSQL($conexion, $script);
            return "Base de datos '{$this->database}' creada correctamente con las tablas equipos, corredores, etapas, clasificacion_etapa y abandonos.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al crear la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptSQL($conexion, $script);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al borrar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScriptSQL($conexion, $script);
            return "Base de datos '{$this->database}' reinicializada: se ha vaciado el contenido de todas las tablas.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al reinicializar la base de datos: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion instanceof mysqli) {
                /* Se reactivan las claves foráneas aunque el script se haya interrumpido por un error */
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                $conexion->close();
            }
        }
    }

    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $consultaPre = null;
        $archivo = false;
        try {
            $nombreArchivo = __DIR__ . "/etapas.csv";
            if (!file_exists($nombreArchivo)) {
                throw new Exception("No se encuentra el archivo etapas.csv.");
            }

            $conexion = $this->conectarBaseDatos();
            $consultaPre = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            $archivo = fopen($nombreArchivo, "r");
            if (!$archivo) {
                throw new Exception("No se pudo abrir el archivo etapas.csv.");
            }

            /* La primera línea contiene los nombres de las columnas: num;fecha;salida;llegada;distancia;tipo */
            fgetcsv($archivo, 0, ";");

            $insertadas = 0;
            while (($fila = fgetcsv($archivo, 0, ";")) !== false) {
                if (count($fila) < 5) {
                    continue; /* Línea vacía o incompleta */
                }
                $etapa = (int) $fila[0];
                $fecha = $fila[1];
                $salida = $fila[2];
                $llegada = $fila[3];
                $kilometros = (float) $fila[4]; /* "110.2 km" se convierte en 110.2 */

                $consultaPre->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $consultaPre->execute();
                $insertadas++;
            }

            return "Cargadas $insertadas etapas desde etapas.csv en la tabla etapas.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar las etapas (CSV): " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($archivo) {
                fclose($archivo);
            }
            if ($consultaPre instanceof mysqli_stmt) {
                $consultaPre->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $insertarEquipo = null;
        $insertarCorredor = null;
        try {
            /* lavuelta.json es el archivo de las prácticas de ECMAScript (carpeta js/recursos) */
            $datos = file_get_contents(__DIR__ . "/../js/recursos/lavuelta.json");
            if ($datos === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json.");
            }

            /* Se convierte el JSON en un objeto PHP */
            $json = json_decode($datos);
            if ($json === null) {
                throw new Exception("El archivo lavuelta.json no contiene un JSON válido.");
            }

            $conexion = $this->conectarBaseDatos();
            $insertarEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $insertarCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $numEquipos = 0;
            $numCorredores = 0;
            foreach ($json->equipos as $indice => $equipo) {
                /* El JSON no tiene identificador de equipo: se numeran en orden de aparición */
                $idEquipo = $indice + 1;
                $codigoUci = $equipo->codigo_uci;
                $nombreEquipo = $equipo->nombre;
                $insertarEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $insertarEquipo->execute();
                $numEquipos++;

                foreach ($equipo->corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    $nombre = $corredor->nombre . " " . $corredor->apellidos;
                    $nacionalidad = $corredor->nacionalidad_codigo;
                    $insertarCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $insertarCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Cargados $numEquipos equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            if ($insertarEquipo instanceof mysqli_stmt) {
                $insertarEquipo->close();
            }
            if ($insertarCorredor instanceof mysqli_stmt) {
                $insertarCorredor->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $consultaPre = null;
        try {
            $datos = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($datos === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml.");
            }

            /* Se convierte el string en un objeto XML */
            $xml = new SimpleXMLElement($datos);

            $conexion = $this->conectarBaseDatos();
            $consultaPre = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa['numero'];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono['dorsal'];
                    $motivo = (string) $abandono;
                    $consultaPre->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $consultaPre->execute();
                    $insertados++;
                }
            }

            return "Cargados $insertados abandonos desde abandonos.xml en la tabla abandonos.";
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar los abandonos (XML): " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            if ($consultaPre instanceof mysqli_stmt) {
                $consultaPre->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $corredores = [];
            $archivo = false;
            try {
                $archivo = fopen(__DIR__ . "/etapa21.csv", "r");
                if (!$archivo) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv.");
                }

                /* Cabecera: Puesto;Corredor;Dorsal;Equipo;Tiempo;Diferencia;Bonificacion;Penalizacion */
                fgetcsv($archivo, 0, ";");

                while (($fila = fgetcsv($archivo, 0, ";")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $corredores[] = new Corredor($fila[0], $fila[1], $fila[2], $fila[3],
                                                 $fila[4], $fila[5], $fila[6], $fila[7]);
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer la etapa 21 (etapa21.csv): " . $e->getMessage());
            } finally {
                if ($archivo) {
                    fclose($archivo);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }

    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        /* Descargar varias etapas puede superar los 30 segundos que PHP permite por defecto */
        set_time_limit(600);

        $conexion = null;
        $consultaPre = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $consultaPre = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            $sinDatos = [];
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    /* El scraper devuelve un registro con dorsal 0 si la etapa no tiene clasificación publicada */
                    if ($dorsal === 0) {
                        $sinDatos[] = $numEtapa;
                        continue;
                    }
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    $consultaPre->bind_param("iiiiii", $numEtapa, $dorsal, $posicion,
                                             $tiempo, $bonificacion, $penalizacion);
                    $consultaPre->execute();
                    $insertados++;
                }
            }

            $mensaje = "Cargadas las clasificaciones de las etapas 1 a $etapa ($insertados registros en la tabla clasificacion_etapa).";
            if (count($sinDatos) > 0) {
                $mensaje .= " Etapas sin clasificación publicada: " . implode(", ", $sinDatos) . ".";
            }
            return $mensaje;
        } catch (mysqli_sql_exception $e) {
            return "Error de MySQL al cargar las clasificaciones de las etapas: " . $e->getMessage();
        } catch (Exception $e) {
            return "Error al cargar las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($consultaPre instanceof mysqli_stmt) {
                $consultaPre->close();
            }
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            /* Última etapa con clasificaciones cargadas (NULL si la tabla está vacía) */
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $resultado->free();
            $ultimaEtapa = (int) ($fila['ultima'] ?? 0);

            if ($ultimaEtapa === 0) {
                return [
                    'etapaActual' => 0,
                    'infoEtapa'   => '',
                    'etapa'       => [],
                    'general'     => [],
                    'equipos'     => []
                ];
            }

            return [
                'etapaActual' => $ultimaEtapa,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $ultimaEtapa),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $ultimaEtapa),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $ultimaEtapa),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $ultimaEtapa)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("error en la consulta a la base de datos (" . $e->getMessage() . ")");
        } finally {
            if ($conexion instanceof mysqli) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $consultaPre = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $consultaPre->bind_param("i", $etapa);
        $consultaPre->execute();
        $resultado = $consultaPre->get_result();
        $fila = $resultado->fetch_assoc();
        $resultado->free();
        $consultaPre->close();

        if ($fila === null) {
            return "";
        }

        /* La fecha se guarda como DATE (aaaa-mm-dd) */
        $fecha = new DateTime($fila['fecha']);
        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fecha->format("d/m/Y");
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $consultaPre = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $consultaPre->bind_param("i", $etapa);
        $consultaPre->execute();
        $resultado = $consultaPre->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => $fila['posicion'],
                'dorsal'       => $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo']
            ];
        }

        $resultado->free();
        $consultaPre->close();
        return $clasificacion;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        /* La consulta suma tiempo - bonificaciones + penalizaciones y excluye a los que han abandonado */
        $consultaPre = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $consultaPre->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $consultaPre->execute();
        $resultado = $consultaPre->get_result();

        $clasificacion = [];
        $posicion = 0;
        while ($fila = $resultado->fetch_assoc()) {
            $posicion++;
            $clasificacion[] = [
                'posicion'     => $posicion,
                'dorsal'       => $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo_total']
            ];
        }

        $resultado->free();
        $consultaPre->close();
        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        /* Filas ordenadas por etapa, equipo y tiempo: las 3 primeras de cada etapa y equipo son los 3 mejores tiempos */
        $consultaPre = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $consultaPre->bind_param("i", $hastaEtapa);
        $consultaPre->execute();
        $resultado = $consultaPre->get_result();

        $equipos = [];          /* Código UCI y nombre de cada equipo */
        $totales = [];          /* Tiempo total de cada equipo en segundos */
        $corredoresSumados = []; /* Tiempos ya sumados de cada equipo en cada etapa */
        while ($fila = $resultado->fetch_assoc()) {
            $idEquipo = $fila['id_equipo'];
            $clave = $fila['etapa'] . "-" . $idEquipo;

            if (!isset($totales[$idEquipo])) {
                $equipos[$idEquipo] = ['codigo_uci' => $fila['codigo_uci'], 'equipo' => $fila['equipo']];
                $totales[$idEquipo] = 0;
            }
            if (!isset($corredoresSumados[$clave])) {
                $corredoresSumados[$clave] = 0;
            }

            if ($corredoresSumados[$clave] < 3) {
                $totales[$idEquipo] += $fila['tiempo_segundos'];
                $corredoresSumados[$clave]++;
            }
        }
        $resultado->free();
        $consultaPre->close();

        /* De menor a mayor tiempo total, manteniendo el identificador del equipo */
        asort($totales);

        $clasificacion = [];
        $posicion = 0;
        foreach ($totales as $idEquipo => $segundos) {
            $posicion++;
            $clasificacion[] = [
                'posicion'   => $posicion,
                'codigo_uci' => $equipos[$idEquipo]['codigo_uci'],
                'equipo'     => $equipos[$idEquipo]['equipo'],
                'tiempo'     => sprintf("%d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }
        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
