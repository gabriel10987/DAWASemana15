const mysql = require('mysql');
const express = require('express');
const { body, validationResult } = require('express-validator');
const app = express();
const port = 3000;

// Configurar Pug como motor de plantillas
app.set('view engine', 'pug');
app.set('views', './views');

// Configurar Express.js para servir archivos estáticos desde la carpeta "public"
app.use(express.static('public'));

// Middleware para procesar datos enviados en formularios
app.use(express.urlencoded({ extended: true }));

// Configuración de la conexión a MySQL
const connection = mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '', // Cambia si tienes contraseña
    database: 'webdb' // Cambia al nombre de tu base de datos
});

// Conexión a la base de datos
connection.connect((error) => {
    if (error) {
        console.error('Error al conectar a MySQL:', error);
        return;
    }
    console.log('Conexión exitosa a MySQL');
});

// Ruta principal: Obtener todos los alumnos con su curso
app.get('/', (req, res) => {
    // Obtener los cursos disponibles
    connection.query('SELECT * FROM cursos', (error, cursos) => {
        if (error) {
            console.error('Error al obtener los cursos: ', error);
            return;
        }

        // Obtener los alumnos con su curso
        connection.query(`
            SELECT alumnos.id, alumnos.nombre, alumnos.edad, cursos.nombre AS curso
            FROM alumnos
            JOIN cursos ON alumnos.curso_id = cursos.id
        `, (error, results) => {
            if (error) {
                console.error('Error al obtener los alumnos: ', error);
                return;
            }
            res.render('index', { datos: results, cursos: cursos });
        });
    });
});

// Ruta para agregar un nuevo alumno
app.post(
    '/',
    [
        body('nombre')
            .isLength({ min: 3, max: 50 })
            .withMessage('El nombre debe tener entre 3 y 50 caracteres.'),
        body('edad')
            .isInt({ min: 1, max: 100 })
            .withMessage('La edad debe ser un número entre 1 y 100.'),
        body('curso_id')
            .isInt()
            .withMessage('Debe seleccionar un curso válido.')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return connection.query('SELECT * FROM cursos', (error, cursos) => {
                if (error) {
                    console.error('Error al obtener los cursos:', error);
                    return res.status(500).send('Error en el servidor');
                }
                return res.status(400).render('index', {
                    datos: [],
                    cursos: cursos,
                    errors: errors.array(),
                    message: null
                });
            });
        }

        const { nombre, edad, curso_id } = req.body;
        const consulta = 'INSERT INTO alumnos (nombre, edad, curso_id) VALUES (?, ?, ?)';

        connection.query(consulta, [nombre, edad, curso_id], (error) => {
            if (error) {
                console.error('Error al insertar los datos:', error);
                return res.redirect('/?message=Hubo un error al agregar el alumno');
            }
            res.redirect('/?message=Alumno agregado exitosamente');
        });
    }
);

// Ruta para editar un alumno
app.get('/editar/:id', (req, res) => {
    const { id } = req.params;

    connection.query('SELECT * FROM alumnos WHERE id = ?', [id], (error, results) => {
        if (error) {
            console.error('Error al obtener los datos: ', error);
            return;
        }
        // Obtener lista de cursos
        connection.query('SELECT * FROM cursos', (error, cursos) => {
            if (error) {
                console.error('Error al obtener los cursos: ', error);
                return;
            }

            res.render('editar', { alumno: results[0], cursos: cursos });
        });
    });
});

// Ruta para editar un alumno
app.post(
    '/editar/:id',
    [
        body('nombre')
            .isLength({ min: 3, max: 50 })
            .withMessage('El nombre debe tener entre 3 y 50 caracteres.'),
        body('edad')
            .isInt({ min: 1, max: 100 })
            .withMessage('La edad debe ser un número entre 1 y 100.'),
        body('curso_id')
            .isInt()
            .withMessage('Debe seleccionar un curso válido.')
    ],
    (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return connection.query('SELECT * FROM cursos', (error, cursos) => {
                if (error) {
                    console.error('Error al obtener los cursos:', error);
                    return res.status(500).send('Error en el servidor');
                }
                return res.status(400).render('editar', {
                    alumno: req.body,
                    cursos: cursos,
                    errors: errors.array(),
                    message: null
                });
            });
        }

        const { id } = req.params;
        const { nombre, edad, curso_id } = req.body;
        const consulta = 'UPDATE alumnos SET nombre = ?, edad = ?, curso_id = ? WHERE id = ?';

        connection.query(consulta, [nombre, edad, curso_id, id], (error) => {
            if (error) {
                console.error('Error al actualizar los datos:', error);
                return res.redirect(`/editar/${id}?message=Hubo un error al actualizar el alumno`);
            }
            res.redirect(`/?message=Alumno actualizado exitosamente`);
        });
    }
);

// Ruta para eliminar un alumno
app.get('/eliminar/:id', (req, res) => {
    const { id } = req.params;
    const consulta = 'DELETE FROM alumnos WHERE id = ?';
    
    connection.query(consulta, [id], (error) => {
        if (error) {
            console.error('Error al eliminar los datos: ', error);
            return res.redirect('/?message=Hubo un error al eliminar el alumno');
        }
        res.redirect('/?message=Alumno eliminado exitosamente');
    });
});

// Iniciar el servidor
app.listen(port, () => { 
    console.log(`Servidor en ejecución en http://localhost:${port}`);
});
