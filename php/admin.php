<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorAdmin.php
require_once 'controladorAdmin.php';
//Crear instancia de la clase ControladorAdmin
$controlador = new ControladorAdmin();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Admin
$contenidoMain = $controlador->obtenerContenidoMain();
?>
<!DOCTYPE HTML>

<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Administración</title>

    <meta name="author" content="Samuel García García" />
    <meta name="description" content="Documento admin.php del proyecto LaVuelta2026" />

    <meta name ="viewport" content ="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo (admin.php está en la carpeta php)-->
    <link rel="icon" href="../multimedia/favicon.png" />
    <link rel="stylesheet" type="text/css" href="../estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="../estilo/layout.css" />

    <script src="../js/menu.js" defer></script>
    <script src="../js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="../index.html" title="Página de inicio del proyecto LaVuelta2026">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href="../index.html" title="Página de inicio del proyecto LaVuelta2026">Inicio</a>
            <a href="../ciclista.html" title="Información sobre el ciclista">Ciclista</a>
            <a href="../equipo.html" title="Información sobre el equipo del ciclista">Equipo</a>
            <a href="../etapa.html" title="Información sobre la etapa">Etapa</a>
            <a href="../meteorologia.html" title="Información meteorológica de la etapa">Meteorología</a>
            <a href="../clasificaciones.php" title="Clasificaciones de La Vuelta 2026">Clasificaciones</a>
            <a href="../juegos.html" title="Juego de preguntas sobre la etapa">Juegos</a>
            <a href="../ayuda.html" title="Ayuda sobre el uso del proyecto LaVuelta2026">Ayuda</a>
        </nav>
    </header>

    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="../multimedia/buscador.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar..." />
        </search>
        <a href="admin.php" aria-current="page" title="Zona de administración de la base de datos de LaVuelta2026"><img src="../multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>

    <nav aria-label="migas">
        <ol>
            <li><a href="../index.html" title="Página de inicio del proyecto LaVuelta2026">Inicio</a></li>
            <li>&gt;&gt;</li>
            <li>Admin</li>
        </ol>
    </nav>

    <main>
        <?= $contenidoMain ?>

    </main>
    <footer>
        <p>Samuel García García</p>
        <address>
            <a href="mailto:UO307097@uniovi.es">UO307097@uniovi.es</a>
        </address>
    </footer>
</body>
</html>
