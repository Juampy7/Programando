/* Ejercicios de parcial (3.ª parte): biblioteca, estacionamiento por hora y turnos médicos.
   Resolución 1: sin MVC ni base de datos, con arreglos (ArrayList).
   Resolución 2: patrón MVC con persistencia en MariaDB/MySQL usando JDBC. */
(function () {
  const { html } = PDP;
  const J = String.raw;
  PDP.ejercicios = PDP.ejercicios || [];
  const conexion = base => ['Conexion.java', J`
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class Conexion {
    private static final String URL = "jdbc:mariadb://localhost:3306/` + base + J`";

    public static Connection obtener() throws SQLException {
        return DriverManager.getConnection(URL, "root", "");
    }
}`];
  const main = (vista, ctrl, modelo) => ['Main.java', J`
import javax.swing.SwingUtilities;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            ` + vista + J` vista = new ` + vista + J`();
            new ` + ctrl + J`(new ` + modelo + J`(), vista);
            vista.setVisible(true);
        });
    }
}`];
  const main1 = ventana => ['Main.java', J`
import javax.swing.SwingUtilities;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> new ` + ventana + J`().setVisible(true));
    }
}`];

  // ===================================================================== Biblioteca
  PDP.ejercicios.push({
    id: 'biblioteca', tipo: 'parcial', n: 7,
    title: 'Préstamo de libros (biblioteca)',
    sub: 'Préstamo, devolución y baja; pendientes e historiales por alumno y por ejemplar; máximo 3 libros sin devolver.',
    conceptos: ['LocalDate', 'null como dato', 'Validación', 'ArrayList', 'JTable', 'MVC', 'IS NULL', 'UPDATE', 'CHECK'],
    enunciado: html`
<p>Este tema apareció en dos parciales. La resolución cubre las dos versiones.</p>
<p><b>Versión A.</b> Préstamo de libros. Datos: DNI, código del libro, fecha de préstamo, fecha de devolución.</p>
<ul>
  <li>Operaciones: registrar préstamo (graba DNI, código y fecha) y registrar devolución (agrega la fecha de devolución).</li>
  <li>Listar por DNI: muestra el historial de un socio. Listar por código: muestra el historial de un libro.</li>
  <li>Validación: no se permite prestar un libro a un socio con 3 préstamos pendientes de devolución.</li>
</ul>
<p><b>Versión B.</b> Sistema para hacer préstamos de libros (biblioteca).</p>
<ul>
  <li>El sistema tiene una sola tabla llamada <code>prestamo</code>. Contiene <code>dni</code>, <code>codigoejemplar</code>, <code>fechaprestamo</code>, <code>fechadevolucion</code>.</li>
  <li>Si la fila no tiene fecha de devolución, el libro aún no ha sido devuelto.</li>
  <li>Permitir las operaciones de: préstamo (alta), devolución (update para ingresar la fecha de devolución) y baja.</li>
  <li>Listados: libros pendientes de devolución; historial de libros prestados a un alumno; historial de alumnos que se llevaron un ejemplar.</li>
  <li>Inteligencia del sistema: no permitirá prestar un libro a un alumno que tiene 3 libros sin devolver. Controla que la fecha de devolución no sea anterior a la fecha de préstamo.</li>
</ul>`,
    analisis: html`
<p>El dato clave es la <strong>fecha de devolución vacía</strong>: en Java es <code>null</code> y en la base es <code>NULL</code>. Con eso se sabe qué está pendiente, sin un atributo extra.</p>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Préstamo (alta)</td><td><code>new Prestamo(dni, código, fecha)</code> con la devolución en <code>null</code>.</td></tr>
    <tr><td>Máximo 3 sin devolver</td><td><code>Biblioteca.prestar</code> cuenta los préstamos pendientes del DNI. En SQL: <code>COUNT(*) … WHERE dni = ? AND fechadevolucion IS NULL</code>.</td></tr>
    <tr><td>Devolución (update)</td><td><code>prestamo.devolver(fecha)</code>: rechaza si ya se devolvió o si la fecha es anterior al préstamo (<code>isBefore</code>). En la base, un <code>UPDATE</code> y un <code>CHECK</code> de respaldo.</td></tr>
    <tr><td>Baja</td><td>Eliminar el préstamo elegido en la tabla, con confirmación.</td></tr>
    <tr><td>Tres listados</td><td>Pendientes, historial de un alumno (por DNI) e historial de un ejemplar (por código), con la cantidad de resultados.</td></tr>
  </tbody>
</table>
<div class="note"><strong>Supuesto agregado:</strong> un ejemplar es un libro físico, así que no se puede prestar de nuevo mientras no se devuelva. La tabla de la versión B suma una columna <code>id</code> como clave primaria: ninguna de las cuatro columnas identifica por sí sola un préstamo (el mismo alumno puede llevarse el mismo ejemplar varias veces).</div>`,
    uml: {
      label: 'Diagrama de clases de la biblioteca',
      classes: [
        { id: 'P', name: 'Prestamo', x: 10, y: 10, attrs: ['- id: int', '- dni: int', '- codigo: String', '- fechaPrestamo: LocalDate', '- fechaDevolucion: LocalDate'], methods: ['+ devolver(fecha: LocalDate): void', '+ isPendiente(): boolean', '+ getters'] },
        { id: 'B', name: 'Biblioteca', x: 400, y: 10, attrs: ['+ MAX_PENDIENTES: int = 3 {static}', '- prestamos: ArrayList<Prestamo>'], methods: ['+ prestar(p: Prestamo): void', '+ devolver(p: Prestamo, fecha: LocalDate): void', '+ eliminar(p: Prestamo): void', '+ pendientes(): ArrayList<Prestamo>', '+ historialAlumno(dni: int): ArrayList<Prestamo>', '+ historialEjemplar(cod: String): ArrayList<Prestamo>'] }
      ],
      rels: [{ from: 'P', to: 'B', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VBiblioteca', ctrl: 'ControladorBiblioteca', modelo: 'Biblioteca', dao: 'PrestamoDAO', entidad: 'Prestamo' },
    demo: 'biblioteca',
    res1: {
      intro: html`<p>La regla de la fecha de devolución vive en <code>Prestamo</code>; la de los 3 pendientes, en <code>Biblioteca</code>, porque necesita mirar todos los préstamos. La ventana guarda la lista que está mostrando para saber qué préstamo es cada fila.</p>`,
      files: [
        ['Prestamo.java', J`
import java.time.LocalDate;

public class Prestamo {
    private int id;                           // lo usa la resolución con base de datos
    private int dni;
    private String codigo;                    // código del ejemplar
    private LocalDate fechaPrestamo;
    private LocalDate fechaDevolucion;        // null: todavía no se devolvió

    public Prestamo(int id, int dni, String codigo, LocalDate fechaPrestamo, LocalDate fechaDevolucion) {
        if (dni <= 0) throw new IllegalArgumentException("DNI inválido");
        if (codigo == null || codigo.trim().isEmpty()) throw new IllegalArgumentException("Falta el código del ejemplar");
        if (fechaPrestamo == null) throw new IllegalArgumentException("Falta la fecha de préstamo");
        this.id = id;
        this.dni = dni;
        this.codigo = codigo.trim().toUpperCase();
        this.fechaPrestamo = fechaPrestamo;
        if (fechaDevolucion != null) devolver(fechaDevolucion);
    }

    public void devolver(LocalDate fecha) {
        if (fechaDevolucion != null) throw new IllegalStateException("Ese préstamo ya se devolvió el " + fechaDevolucion);
        if (fecha == null) throw new IllegalArgumentException("Falta la fecha de devolución");
        if (fecha.isBefore(fechaPrestamo)) {
            throw new IllegalArgumentException("La devolución no puede ser anterior al préstamo (" + fechaPrestamo + ")");
        }
        fechaDevolucion = fecha;
    }

    public boolean isPendiente() { return fechaDevolucion == null; }

    public int getId() { return id; }
    public int getDni() { return dni; }
    public String getCodigo() { return codigo; }
    public LocalDate getFechaPrestamo() { return fechaPrestamo; }
    public LocalDate getFechaDevolucion() { return fechaDevolucion; }
}`],
        ['Biblioteca.java', J`
import java.time.LocalDate;
import java.util.ArrayList;

public class Biblioteca {
    public static final int MAX_PENDIENTES = 3;

    private ArrayList<Prestamo> prestamos = new ArrayList<>();

    public void prestar(Prestamo p) {
        int pendientes = 0;
        for (Prestamo x : prestamos) {
            if (!x.isPendiente()) continue;
            if (x.getDni() == p.getDni()) pendientes++;
            if (x.getCodigo().equals(p.getCodigo())) {
                throw new IllegalArgumentException("El ejemplar " + p.getCodigo() + " está prestado y todavía no se devolvió");
            }
        }
        if (pendientes >= MAX_PENDIENTES) {
            throw new IllegalArgumentException("El alumno " + p.getDni() + " ya tiene " + MAX_PENDIENTES + " libros sin devolver");
        }
        prestamos.add(p);
    }

    public void devolver(Prestamo p, LocalDate fecha) { p.devolver(fecha); }

    public void eliminar(Prestamo p) { prestamos.remove(p); }

    public ArrayList<Prestamo> pendientes() {
        ArrayList<Prestamo> r = new ArrayList<>();
        for (Prestamo p : prestamos) if (p.isPendiente()) r.add(p);
        return r;
    }

    public ArrayList<Prestamo> historialAlumno(int dni) {
        ArrayList<Prestamo> r = new ArrayList<>();
        for (Prestamo p : prestamos) if (p.getDni() == dni) r.add(p);
        return r;
    }

    public ArrayList<Prestamo> historialEjemplar(String codigo) {
        ArrayList<Prestamo> r = new ArrayList<>();
        for (Prestamo p : prestamos) if (p.getCodigo().equals(codigo.trim().toUpperCase())) r.add(p);
        return r;
    }
}`],
        ['VentanaBiblioteca.java', J`
import java.awt.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaBiblioteca extends JFrame {
    private static final String[] LISTADOS = { "Pendientes de devolución", "Historial del alumno (DNI)", "Historial del ejemplar (código)" };

    private Biblioteca biblioteca = new Biblioteca();
    private ArrayList<Prestamo> mostrados = new ArrayList<>();

    private JTextField txtDni = new JTextField(8);
    private JTextField txtCodigo = new JTextField(8);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JButton btnPrestar = new JButton("Prestar");
    private JButton btnDevolver = new JButton("Registrar devolución");
    private JButton btnEliminar = new JButton("Eliminar");
    private JComboBox<String> cboListado = new JComboBox<>(LISTADOS);
    private JButton btnListar = new JButton("Listar");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "DNI", "Ejemplar", "Préstamo", "Devolución" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblCantidad = new JLabel(" ");

    public VentanaBiblioteca() {
        super("Biblioteca");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("DNI")); form.add(txtDni);
        form.add(new JLabel("Ejemplar")); form.add(txtCodigo);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(btnPrestar); form.add(btnDevolver); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(cboListado); abajo.add(btnListar); abajo.add(lblCantidad);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnPrestar.addActionListener(e -> prestar());
        btnDevolver.addActionListener(e -> devolver());
        btnEliminar.addActionListener(e -> eliminar());
        btnListar.addActionListener(e -> listar());
        setSize(880, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        listar();
    }

    private void prestar() {
        try {
            biblioteca.prestar(new Prestamo(0, Integer.parseInt(txtDni.getText().trim()), txtCodigo.getText(),
                    LocalDate.parse(txtFecha.getText().trim()), null));
            txtCodigo.setText("");
            listar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El DNI tiene que ser un número");
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    // La devolución usa la fecha del formulario
    private void devolver() {
        Prestamo p = elegido();
        if (p == null) return;
        try {
            biblioteca.devolver(p, LocalDate.parse(txtFecha.getText().trim()));
            listar();
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void eliminar() {
        Prestamo p = elegido();
        if (p == null) return;
        int r = JOptionPane.showConfirmDialog(this, "¿Eliminar el préstamo del ejemplar " + p.getCodigo() + "?", "Confirmar", JOptionPane.YES_NO_OPTION);
        if (r == JOptionPane.YES_OPTION) {
            biblioteca.eliminar(p);
            listar();
        }
    }

    private Prestamo elegido() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) {
            JOptionPane.showMessageDialog(this, "Elegí un préstamo de la tabla");
            return null;
        }
        return mostrados.get(fila);
    }

    private void listar() {
        try {
            switch (cboListado.getSelectedIndex()) {
                case 0: mostrados = biblioteca.pendientes(); break;
                case 1: mostrados = biblioteca.historialAlumno(Integer.parseInt(txtDni.getText().trim())); break;
                case 2: mostrados = biblioteca.historialEjemplar(txtCodigo.getText()); break;
            }
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Para ver el historial de un alumno, escribí su DNI");
            return;
        }
        modelo.setRowCount(0);
        for (Prestamo p : mostrados) {
            modelo.addRow(new Object[] { p.getDni(), p.getCodigo(), p.getFechaPrestamo(),
                    p.isPendiente() ? "pendiente" : p.getFechaDevolucion() });
        }
        lblCantidad.setText("   " + mostrados.size() + " préstamos");
    }
}`],
        main1('VentanaBiblioteca')
      ]
    },
    res2: {
      intro: html`<p><code>Prestamo</code> es la de la resolución 1. Hay una sola tabla, como pide la versión B. La regla de los 3 pendientes es un <code>COUNT(*)</code> con <code>IS NULL</code> (en SQL, <code>= NULL</code> nunca es verdadero). Para la devolución, el modelo valida con <code>Prestamo.devolver</code> y después hace el <code>UPDATE</code>; el <code>CHECK</code> de la tabla es un respaldo por si alguien modifica la base a mano.</p>`,
      files: [
        ['biblioteca.sql', J`
CREATE DATABASE biblioteca;
USE biblioteca;

CREATE TABLE prestamo (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dni INT NOT NULL,
    codigoejemplar VARCHAR(20) NOT NULL,
    fechaprestamo DATE NOT NULL,
    fechadevolucion DATE NULL,               -- NULL: todavía no se devolvió
    CHECK (fechadevolucion IS NULL OR fechadevolucion >= fechaprestamo)
);`],
        conexion('biblioteca'),
        ['PrestamoDAO.java', J`
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;

public class PrestamoDAO {

    public void insertar(Prestamo p) throws SQLException {
        String sql = "INSERT INTO prestamo (dni, codigoejemplar, fechaprestamo) VALUES (?, ?, ?)";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, p.getDni());
            ps.setString(2, p.getCodigo());
            ps.setDate(3, Date.valueOf(p.getFechaPrestamo()));
            ps.executeUpdate();                  // fechadevolucion queda en NULL
        }
    }

    public int contarPendientesAlumno(int dni) throws SQLException {
        return contar("SELECT COUNT(*) FROM prestamo WHERE dni = ? AND fechadevolucion IS NULL", dni);
    }

    public int contarPendientesEjemplar(String codigo) throws SQLException {
        return contar("SELECT COUNT(*) FROM prestamo WHERE codigoejemplar = ? AND fechadevolucion IS NULL", codigo);
    }

    public void registrarDevolucion(int id, LocalDate fecha) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE prestamo SET fechadevolucion = ? WHERE id = ?")) {
            ps.setDate(1, Date.valueOf(fecha));
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    public void borrar(int id) throws SQLException {
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement("DELETE FROM prestamo WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    public ArrayList<Prestamo> pendientes() throws SQLException {
        return consultar("SELECT * FROM prestamo WHERE fechadevolucion IS NULL ORDER BY fechaprestamo", null);
    }

    public ArrayList<Prestamo> historialAlumno(int dni) throws SQLException {
        return consultar("SELECT * FROM prestamo WHERE dni = ? ORDER BY fechaprestamo", dni);
    }

    public ArrayList<Prestamo> historialEjemplar(String codigo) throws SQLException {
        return consultar("SELECT * FROM prestamo WHERE codigoejemplar = ? ORDER BY fechaprestamo", codigo);
    }

    private int contar(String sql, Object valor) throws SQLException {
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setObject(1, valor);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    private ArrayList<Prestamo> consultar(String sql, Object valor) throws SQLException {
        ArrayList<Prestamo> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            if (valor != null) ps.setObject(1, valor);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Date dev = rs.getDate("fechadevolucion");         // null si no se devolvió
                    lista.add(new Prestamo(rs.getInt("id"), rs.getInt("dni"), rs.getString("codigoejemplar"),
                            rs.getDate("fechaprestamo").toLocalDate(), dev == null ? null : dev.toLocalDate()));
                }
            }
        }
        return lista;
    }
}`],
        ['Biblioteca.java', J`
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;

public class Biblioteca {
    public static final int MAX_PENDIENTES = 3;

    private PrestamoDAO dao = new PrestamoDAO();

    public void prestar(Prestamo p) throws SQLException {
        if (dao.contarPendientesEjemplar(p.getCodigo()) > 0) {
            throw new IllegalArgumentException("El ejemplar " + p.getCodigo() + " está prestado y todavía no se devolvió");
        }
        if (dao.contarPendientesAlumno(p.getDni()) >= MAX_PENDIENTES) {
            throw new IllegalArgumentException("El alumno " + p.getDni() + " ya tiene " + MAX_PENDIENTES + " libros sin devolver");
        }
        dao.insertar(p);
    }

    public void devolver(Prestamo p, LocalDate fecha) throws SQLException {
        p.devolver(fecha);                         // valida: no devuelto antes y fecha no anterior
        dao.registrarDevolucion(p.getId(), fecha);
    }

    public void eliminar(Prestamo p) throws SQLException { dao.borrar(p.getId()); }

    public ArrayList<Prestamo> pendientes() throws SQLException { return dao.pendientes(); }
    public ArrayList<Prestamo> historialAlumno(int dni) throws SQLException { return dao.historialAlumno(dni); }
    public ArrayList<Prestamo> historialEjemplar(String codigo) throws SQLException {
        return dao.historialEjemplar(codigo.trim().toUpperCase());
    }
}`],
        ['VBiblioteca.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.time.LocalDate;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VBiblioteca extends JFrame {
    private static final String[] LISTADOS = { "Pendientes de devolución", "Historial del alumno (DNI)", "Historial del ejemplar (código)" };

    private JTextField txtDni = new JTextField(8);
    private JTextField txtCodigo = new JTextField(8);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JButton btnPrestar = new JButton("Prestar");
    private JButton btnDevolver = new JButton("Registrar devolución");
    private JButton btnEliminar = new JButton("Eliminar");
    private JComboBox<String> cboListado = new JComboBox<>(LISTADOS);
    private JButton btnListar = new JButton("Listar");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "DNI", "Ejemplar", "Préstamo", "Devolución" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblCantidad = new JLabel(" ");
    private ArrayList<Prestamo> mostrados = new ArrayList<>();

    public VBiblioteca() {
        super("Biblioteca (MVC)");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("DNI")); form.add(txtDni);
        form.add(new JLabel("Ejemplar")); form.add(txtCodigo);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(btnPrestar); form.add(btnDevolver); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(cboListado); abajo.add(btnListar); abajo.add(lblCantidad);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnPrestar.setActionCommand("PRESTAR");
        btnDevolver.setActionCommand("DEVOLVER");
        btnEliminar.setActionCommand("ELIMINAR");
        btnListar.setActionCommand("LISTAR");
        setSize(880, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getDni() { return txtDni.getText().trim(); }
    public String getCodigo() { return txtCodigo.getText(); }
    public String getFecha() { return txtFecha.getText().trim(); }
    public int getListado() { return cboListado.getSelectedIndex(); }
    public Prestamo getElegido() {
        int fila = tabla.getSelectedRow();
        return fila == -1 ? null : mostrados.get(fila);
    }

    public void setControlador(ActionListener c) {
        btnPrestar.addActionListener(c);
        btnDevolver.addActionListener(c);
        btnEliminar.addActionListener(c);
        btnListar.addActionListener(c);
    }

    public void mostrar(ArrayList<Prestamo> lista) {
        mostrados = lista;
        modelo.setRowCount(0);
        for (Prestamo p : lista) {
            modelo.addRow(new Object[] { p.getDni(), p.getCodigo(), p.getFechaPrestamo(),
                    p.isPendiente() ? "pendiente" : p.getFechaDevolucion() });
        }
        lblCantidad.setText("   " + lista.size() + " préstamos");
    }

    public boolean confirmar(String mensaje) {
        return JOptionPane.showConfirmDialog(this, mensaje, "Confirmar", JOptionPane.YES_NO_OPTION) == JOptionPane.YES_OPTION;
    }

    public void limpiarCodigo() { txtCodigo.setText(""); }
    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorBiblioteca.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class ControladorBiblioteca implements ActionListener {
    private Biblioteca modelo;
    private VBiblioteca vista;

    public ControladorBiblioteca(Biblioteca modelo, VBiblioteca vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        listar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "PRESTAR":
                    modelo.prestar(new Prestamo(0, Integer.parseInt(vista.getDni()), vista.getCodigo(),
                            LocalDate.parse(vista.getFecha()), null));
                    vista.limpiarCodigo();
                    break;
                case "DEVOLVER": {
                    Prestamo p = vista.getElegido();
                    if (p == null) { vista.error("Elegí un préstamo de la tabla"); return; }
                    modelo.devolver(p, LocalDate.parse(vista.getFecha()));
                    break;
                }
                case "ELIMINAR": {
                    Prestamo p = vista.getElegido();
                    if (p == null) { vista.error("Elegí un préstamo de la tabla"); return; }
                    if (vista.confirmar("¿Eliminar el préstamo del ejemplar " + p.getCodigo() + "?")) modelo.eliminar(p);
                    break;
                }
            }
            listar();
        } catch (NumberFormatException ex) {
            vista.error("El DNI tiene que ser un número");
        } catch (DateTimeParseException ex) {
            vista.error("La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void listar() {
        try {
            switch (vista.getListado()) {
                case 0: vista.mostrar(modelo.pendientes()); break;
                case 1: vista.mostrar(modelo.historialAlumno(Integer.parseInt(vista.getDni()))); break;
                case 2: vista.mostrar(modelo.historialEjemplar(vista.getCodigo())); break;
            }
        } catch (NumberFormatException ex) {
            vista.error("Para ver el historial de un alumno, escribí su DNI");
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VBiblioteca', 'ControladorBiblioteca', 'Biblioteca')
      ]
    },
    tips: html`<ul>
<li>En SQL se pregunta por vacío con <code>IS NULL</code> / <code>IS NOT NULL</code>. <code>fechadevolucion = NULL</code> no da error, pero nunca encuentra nada.</li>
<li>Al leer una columna que puede ser <code>NULL</code>, <code>rs.getDate</code> devuelve <code>null</code>: hay que controlarlo antes de llamar a <code>toLocalDate()</code>.</li>
<li>«Devolución» es un <code>UPDATE</code>, no un alta nueva: la fila del préstamo se completa.</li>
<li>Las dos validaciones son de lugares distintos: la de las fechas mira un solo préstamo (va en <code>Prestamo</code>); la de los 3 pendientes mira todos los del alumno (va en <code>Biblioteca</code> o en una consulta).</li></ul>`
  });

  // ===================================================================== Estacionamiento por hora
  PDP.ejercicios.push({
    id: 'estacionamiento-hora', tipo: 'parcial', n: 8,
    title: 'Estacionamiento por hora',
    sub: 'Ingreso y salida por patente, cobro de $1000 por hora, cobro del día con total y autos que siguen adentro.',
    conceptos: ['Encapsulamiento', 'Cálculo derivado', 'Constantes', 'ArrayList', 'JTable', 'MVC', 'IS NULL', 'UPDATE'],
    enunciado: html`
<ul>
  <li>Sistema para un estacionamiento que cobra por hora.</li>
  <li>Debe permitir registrar el ingreso de un vehículo (patente, fecha, hora de ingreso) y la salida del vehículo (hora de egreso).</li>
  <li>Se cobra $1000 por hora de estadía. Para simplificar, se guarda solo la hora de ingreso y de egreso, y no se toman en cuenta los minutos.</li>
  <li>El botón «listar cobro del día» debe mostrar lo cobrado en un día, totalizando el total cobrado.</li>
  <li>El botón «listar autos in» debe mostrar todos los autos que ingresaron y no salieron aún.</li>
  <li>Este listado permite controlar que no ingresó ningún auto sin registro, ya que esto implicaría que el cajero podría estar robando dinero, cobrando sin registrar ingresos o egresos.</li>
</ul>`,
    analisis: html`
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Ingreso</td><td><code>new Estadia(patente, fecha, horaIngreso)</code>, sin hora de egreso. No puede ingresar una patente que ya está adentro.</td></tr>
    <tr><td>Salida</td><td>Se busca la estadía <strong>abierta</strong> de esa patente y se le registra la hora de egreso, que no puede ser anterior al ingreso.</td></tr>
    <tr><td>$1000 por hora</td><td><code>getImporte() = horas × PRECIO_HORA</code>, con <code>horas = egreso − ingreso</code>. El importe se <strong>calcula</strong>, no se guarda.</td></tr>
    <tr><td>Cobro del día</td><td>Las estadías de esa fecha que ya salieron, con el total debajo de la grilla.</td></tr>
    <tr><td>Autos adentro</td><td>Las estadías sin hora de egreso (en la base, <code>hora_egreso IS NULL</code>).</td></tr>
  </tbody>
</table>
<div class="note"><strong>Supuestos.</strong> Las horas van de 0 a 23 y el auto sale el mismo día que entró. Si entra y sale dentro de la misma hora (por ejemplo, de 10:05 a 10:40, que se guardan las dos como 10), se cobra una hora: no tiene sentido cobrar $0.</div>`,
    uml: {
      label: 'Diagrama de clases del estacionamiento por hora',
      classes: [
        { id: 'E', name: 'Estadia', x: 10, y: 10, attrs: ['+ PRECIO_HORA: double = 1000 {static}', '- id: int', '- patente: String', '- fecha: LocalDate', '- horaIngreso: int', '- horaEgreso: int'], methods: ['+ registrarSalida(hora: int): void', '+ estaAdentro(): boolean', '+ getHoras(): int', '+ getImporte(): double'] },
        { id: 'P', name: 'Playa', x: 400, y: 10, attrs: ['- estadias: ArrayList<Estadia>'], methods: ['+ ingresar(e: Estadia): void', '+ registrarSalida(patente, hora): Estadia', '+ cobroDelDia(fecha: LocalDate): ArrayList<Estadia>', '+ autosAdentro(): ArrayList<Estadia>', '+ total(lista): double {static}'] }
      ],
      rels: [{ from: 'E', to: 'P', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VPlaya', ctrl: 'ControladorPlaya', modelo: 'Playa', dao: 'EstadiaDAO', entidad: 'Estadia' },
    demo: 'estacionamientoHora',
    res1: {
      intro: html`<p>La clase que guarda las estadías se llama <code>Playa</code> (de estacionamiento). La hora se elige con un <code>JComboBox</code> de 0 a 23, así no hay que validar que sea un número. La hora de egreso <code>-1</code> significa «todavía adentro».</p>`,
      files: [
        ['Estadia.java', J`
import java.time.LocalDate;

public class Estadia {
    public static final double PRECIO_HORA = 1000;

    private int id;                       // lo usa la resolución con base de datos
    private String patente;
    private LocalDate fecha;
    private int horaIngreso;
    private int horaEgreso = -1;          // -1: el auto sigue adentro

    public Estadia(int id, String patente, LocalDate fecha, int horaIngreso, int horaEgreso) {
        if (patente == null || patente.trim().isEmpty()) throw new IllegalArgumentException("Falta la patente");
        if (fecha == null) throw new IllegalArgumentException("Falta la fecha");
        if (horaIngreso < 0 || horaIngreso > 23) throw new IllegalArgumentException("La hora va de 0 a 23");
        this.id = id;
        this.patente = patente.trim().toUpperCase().replace(" ", "");
        this.fecha = fecha;
        this.horaIngreso = horaIngreso;
        if (horaEgreso != -1) registrarSalida(horaEgreso);
    }

    public void registrarSalida(int hora) {
        if (!estaAdentro()) throw new IllegalStateException("El " + patente + " ya salió");
        if (hora < horaIngreso || hora > 23) {
            throw new IllegalArgumentException("La salida no puede ser antes del ingreso (" + horaIngreso + " h)");
        }
        horaEgreso = hora;
    }

    public boolean estaAdentro() { return horaEgreso == -1; }

    // Horas completas, sin minutos. Si entra y sale en la misma hora se cobra 1
    public int getHoras() {
        if (estaAdentro()) return 0;
        return Math.max(1, horaEgreso - horaIngreso);
    }

    public double getImporte() { return getHoras() * PRECIO_HORA; }

    public int getId() { return id; }
    public String getPatente() { return patente; }
    public LocalDate getFecha() { return fecha; }
    public int getHoraIngreso() { return horaIngreso; }
    public int getHoraEgreso() { return horaEgreso; }
}`],
        ['Playa.java', J`
import java.time.LocalDate;
import java.util.ArrayList;

public class Playa {
    private ArrayList<Estadia> estadias = new ArrayList<>();

    private Estadia buscarAdentro(String patente) {
        String p = patente.trim().toUpperCase().replace(" ", "");
        for (Estadia e : estadias) {
            if (e.estaAdentro() && e.getPatente().equals(p)) return e;
        }
        return null;
    }

    public void ingresar(Estadia e) {
        if (buscarAdentro(e.getPatente()) != null) throw new IllegalArgumentException("El " + e.getPatente() + " ya está adentro");
        estadias.add(e);
    }

    public Estadia registrarSalida(String patente, int hora) {
        Estadia e = buscarAdentro(patente);
        if (e == null) throw new IllegalArgumentException("No hay ningún auto adentro con la patente " + patente.trim().toUpperCase());
        e.registrarSalida(hora);
        return e;
    }

    public ArrayList<Estadia> cobroDelDia(LocalDate fecha) {
        ArrayList<Estadia> r = new ArrayList<>();
        for (Estadia e : estadias) {
            if (e.getFecha().equals(fecha) && !e.estaAdentro()) r.add(e);
        }
        return r;
    }

    public ArrayList<Estadia> autosAdentro() {
        ArrayList<Estadia> r = new ArrayList<>();
        for (Estadia e : estadias) if (e.estaAdentro()) r.add(e);
        return r;
    }

    public static double total(ArrayList<Estadia> lista) {
        double t = 0;
        for (Estadia e : lista) t += e.getImporte();
        return t;
    }
}`],
        ['VentanaPlaya.java', J`
import java.awt.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaPlaya extends JFrame {
    private Playa playa = new Playa();

    private JTextField txtPatente = new JTextField(8);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JComboBox<Integer> cboHora = new JComboBox<>();
    private JButton btnIngreso = new JButton("Registrar ingreso");
    private JButton btnSalida = new JButton("Registrar salida");
    private JButton btnCobro = new JButton("Listar cobro del día");
    private JButton btnAdentro = new JButton("Listar autos in");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Patente", "Fecha", "Ingreso", "Egreso", "Horas", "Importe" }, 0);
    private JLabel lblResumen = new JLabel(" ");

    public VentanaPlaya() {
        super("Estacionamiento");
        for (int h = 0; h <= 23; h++) cboHora.addItem(h);
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Patente")); form.add(txtPatente);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(new JLabel("Hora")); form.add(cboHora);
        form.add(btnIngreso); form.add(btnSalida);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnCobro); abajo.add(btnAdentro); abajo.add(lblResumen);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(new JTable(modelo)), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnIngreso.addActionListener(e -> ingresar());
        btnSalida.addActionListener(e -> salir());
        btnCobro.addActionListener(e -> listarCobro());
        btnAdentro.addActionListener(e -> listarAdentro());
        setSize(860, 400);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void ingresar() {
        try {
            playa.ingresar(new Estadia(0, txtPatente.getText(), LocalDate.parse(txtFecha.getText().trim()),
                    (Integer) cboHora.getSelectedItem(), -1));
            txtPatente.setText("");
            listarAdentro();
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void salir() {
        try {
            Estadia e = playa.registrarSalida(txtPatente.getText(), (Integer) cboHora.getSelectedItem());
            JOptionPane.showMessageDialog(this, e.getPatente() + ": " + e.getHoras() + " h, cobrar $" + e.getImporte());
            txtPatente.setText("");
            listarAdentro();
        } catch (IllegalArgumentException | IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void listarCobro() {
        try {
            LocalDate fecha = LocalDate.parse(txtFecha.getText().trim());
            ArrayList<Estadia> lista = playa.cobroDelDia(fecha);
            mostrar(lista);
            lblResumen.setText("   Cobro del " + fecha + ": " + lista.size() + " autos   Total: $" + Playa.total(lista));
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        }
    }

    private void listarAdentro() {
        ArrayList<Estadia> lista = playa.autosAdentro();
        mostrar(lista);
        lblResumen.setText("   " + lista.size() + " autos adentro");
    }

    private void mostrar(ArrayList<Estadia> lista) {
        modelo.setRowCount(0);
        for (Estadia e : lista) {
            modelo.addRow(new Object[] { e.getPatente(), e.getFecha(), e.getHoraIngreso() + " h",
                    e.estaAdentro() ? "adentro" : e.getHoraEgreso() + " h", e.getHoras(), e.getImporte() });
        }
    }
}`],
        main1('VentanaPlaya')
      ]
    },
    res2: {
      intro: html`<p><code>Estadia</code> es la de la resolución 1. En la tabla, la hora de egreso es <code>NULL</code> mientras el auto está adentro. Para la salida, el modelo busca la estadía abierta, le aplica <code>registrarSalida</code> (que valida) y graba con <code>UPDATE</code>.</p>`,
      files: [
        ['estacionamiento.sql', J`
CREATE DATABASE estacionamiento;
USE estacionamiento;

CREATE TABLE estadias (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patente VARCHAR(10) NOT NULL,
    fecha DATE NOT NULL,
    hora_ingreso INT NOT NULL,
    hora_egreso INT NULL                -- NULL: el auto sigue adentro
);`],
        conexion('estacionamiento'),
        ['EstadiaDAO.java', J`
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;

public class EstadiaDAO {

    public void insertar(Estadia e) throws SQLException {
        String sql = "INSERT INTO estadias (patente, fecha, hora_ingreso) VALUES (?, ?, ?)";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, e.getPatente());
            ps.setDate(2, Date.valueOf(e.getFecha()));
            ps.setInt(3, e.getHoraIngreso());
            ps.executeUpdate();
        }
    }

    public void registrarSalida(Estadia e) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE estadias SET hora_egreso = ? WHERE id = ?")) {
            ps.setInt(1, e.getHoraEgreso());
            ps.setInt(2, e.getId());
            ps.executeUpdate();
        }
    }

    // La estadía abierta de esa patente, o null
    public Estadia buscarAdentro(String patente) throws SQLException {
        ArrayList<Estadia> r = consultar("SELECT * FROM estadias WHERE patente = ? AND hora_egreso IS NULL", patente);
        return r.isEmpty() ? null : r.get(0);
    }

    public ArrayList<Estadia> cobroDelDia(LocalDate fecha) throws SQLException {
        return consultar("SELECT * FROM estadias WHERE fecha = ? AND hora_egreso IS NOT NULL ORDER BY hora_egreso", Date.valueOf(fecha));
    }

    public ArrayList<Estadia> autosAdentro() throws SQLException {
        return consultar("SELECT * FROM estadias WHERE hora_egreso IS NULL ORDER BY fecha, hora_ingreso", null);
    }

    private ArrayList<Estadia> consultar(String sql, Object valor) throws SQLException {
        ArrayList<Estadia> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            if (valor != null) ps.setObject(1, valor);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    // getInt devuelve 0 si la columna es NULL: por eso se pregunta con getObject
                    int egreso = rs.getObject("hora_egreso") == null ? -1 : rs.getInt("hora_egreso");
                    lista.add(new Estadia(rs.getInt("id"), rs.getString("patente"), rs.getDate("fecha").toLocalDate(),
                            rs.getInt("hora_ingreso"), egreso));
                }
            }
        }
        return lista;
    }
}`],
        ['Playa.java', J`
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;

public class Playa {
    private EstadiaDAO dao = new EstadiaDAO();

    public void ingresar(Estadia e) throws SQLException {
        if (dao.buscarAdentro(e.getPatente()) != null) throw new IllegalArgumentException("El " + e.getPatente() + " ya está adentro");
        dao.insertar(e);
    }

    public Estadia registrarSalida(String patente, int hora) throws SQLException {
        Estadia e = dao.buscarAdentro(patente.trim().toUpperCase().replace(" ", ""));
        if (e == null) throw new IllegalArgumentException("No hay ningún auto adentro con la patente " + patente.trim().toUpperCase());
        e.registrarSalida(hora);              // valida la hora
        dao.registrarSalida(e);
        return e;
    }

    public ArrayList<Estadia> cobroDelDia(LocalDate fecha) throws SQLException { return dao.cobroDelDia(fecha); }
    public ArrayList<Estadia> autosAdentro() throws SQLException { return dao.autosAdentro(); }

    public static double total(ArrayList<Estadia> lista) {
        double t = 0;
        for (Estadia e : lista) t += e.getImporte();
        return t;
    }
}`],
        ['VPlaya.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.time.LocalDate;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VPlaya extends JFrame {
    private JTextField txtPatente = new JTextField(8);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JComboBox<Integer> cboHora = new JComboBox<>();
    private JButton btnIngreso = new JButton("Registrar ingreso");
    private JButton btnSalida = new JButton("Registrar salida");
    private JButton btnCobro = new JButton("Listar cobro del día");
    private JButton btnAdentro = new JButton("Listar autos in");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Patente", "Fecha", "Ingreso", "Egreso", "Horas", "Importe" }, 0);
    private JLabel lblResumen = new JLabel(" ");

    public VPlaya() {
        super("Estacionamiento (MVC)");
        for (int h = 0; h <= 23; h++) cboHora.addItem(h);
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Patente")); form.add(txtPatente);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(new JLabel("Hora")); form.add(cboHora);
        form.add(btnIngreso); form.add(btnSalida);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnCobro); abajo.add(btnAdentro); abajo.add(lblResumen);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(new JTable(modelo)), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnIngreso.setActionCommand("INGRESO");
        btnSalida.setActionCommand("SALIDA");
        btnCobro.setActionCommand("COBRO");
        btnAdentro.setActionCommand("ADENTRO");
        setSize(860, 400);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getPatente() { return txtPatente.getText(); }
    public String getFecha() { return txtFecha.getText().trim(); }
    public int getHora() { return (Integer) cboHora.getSelectedItem(); }

    public void setControlador(ActionListener c) {
        btnIngreso.addActionListener(c);
        btnSalida.addActionListener(c);
        btnCobro.addActionListener(c);
        btnAdentro.addActionListener(c);
    }

    public void mostrar(ArrayList<Estadia> lista, String resumen) {
        modelo.setRowCount(0);
        for (Estadia e : lista) {
            modelo.addRow(new Object[] { e.getPatente(), e.getFecha(), e.getHoraIngreso() + " h",
                    e.estaAdentro() ? "adentro" : e.getHoraEgreso() + " h", e.getHoras(), e.getImporte() });
        }
        lblResumen.setText("   " + resumen);
    }

    public void limpiar() { txtPatente.setText(""); }
    public void aviso(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorPlaya.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;

public class ControladorPlaya implements ActionListener {
    private Playa modelo;
    private VPlaya vista;

    public ControladorPlaya(Playa modelo, VPlaya vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        listarAdentro();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "INGRESO":
                    modelo.ingresar(new Estadia(0, vista.getPatente(), LocalDate.parse(vista.getFecha()), vista.getHora(), -1));
                    vista.limpiar();
                    listarAdentro();
                    break;
                case "SALIDA":
                    Estadia es = modelo.registrarSalida(vista.getPatente(), vista.getHora());
                    vista.aviso(es.getPatente() + ": " + es.getHoras() + " h, cobrar $" + es.getImporte());
                    vista.limpiar();
                    listarAdentro();
                    break;
                case "COBRO":
                    LocalDate fecha = LocalDate.parse(vista.getFecha());
                    ArrayList<Estadia> lista = modelo.cobroDelDia(fecha);
                    vista.mostrar(lista, "Cobro del " + fecha + ": " + lista.size() + " autos   Total: $" + Playa.total(lista));
                    break;
                case "ADENTRO":
                    listarAdentro();
                    break;
            }
        } catch (DateTimeParseException ex) {
            vista.error("La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void listarAdentro() {
        try {
            ArrayList<Estadia> lista = modelo.autosAdentro();
            vista.mostrar(lista, lista.size() + " autos adentro");
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VPlaya', 'ControladorPlaya', 'Playa')
      ]
    },
    tips: html`<ul>
<li>El importe es un <strong>dato derivado</strong>: se calcula con las horas. Guardarlo en la tabla abre la puerta a inconsistencias (justo lo que el enunciado quiere controlar).</li>
<li>El total del día también se puede pedir a la base: <code>SELECT SUM(GREATEST(hora_egreso - hora_ingreso, 1)) * 1000 FROM estadias WHERE fecha = ? AND hora_egreso IS NOT NULL</code>. Pero así la regla de cobro queda escrita dos veces.</li>
<li><code>rs.getInt</code> devuelve 0 cuando la columna es <code>NULL</code>. Si 0 es un valor válido (la hora 0), hay que preguntar con <code>rs.getObject(...) == null</code> o <code>rs.wasNull()</code>.</li>
<li>Normalizar la patente (mayúsculas, sin espacios) evita que «ab 123 cd» y «AB123CD» sean autos distintos.</li></ul>`
  });

  // ===================================================================== Turnos médicos
  PDP.ejercicios.push({
    id: 'turnos-medicos', tipo: 'parcial', n: 9,
    title: 'Turnos médicos',
    sub: 'Validación antes de grabar, sin dos turnos con el mismo médico, día y hora; listados por día y por médico con contador; estados.',
    conceptos: ['Validación', 'LocalDate y LocalTime', 'Constantes', 'Estados', 'ArrayList', 'JTable', 'JComboBox', 'MVC', 'WHERE dinámico'],
    enunciado: html`
<ul>
  <li>Sistema para registrar turnos médicos. Registrar DNI, médico, fecha, hora y lo que crea necesario.</li>
  <li>Validar los datos antes de grabar el turno. No permitir sacar dos turnos el mismo día a la misma hora con el mismo médico.</li>
  <li>Listado de pacientes por día y por médico.</li>
  <li>Contador de resultados en los listados.</li>
  <li><i>Opcional:</i> permitir modificar un turno para cargar un estado (reservado, cancelado, presente, atendido).</li>
</ul>`,
    analisis: html`
<p>«Lo que crea necesario»: se agrega el <strong>nombre del paciente</strong> (un listado de pacientes con solo DNI no sirve) y el <strong>estado</strong> del opcional.</p>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Validar antes de grabar</td><td>En el constructor de <code>Turno</code>: DNI de 7 u 8 dígitos, nombre, médico, fecha y hora dentro del horario de atención (de 8:00 a 19:30, cada media hora). Al sacar un turno, además, la fecha no puede ser pasada.</td></tr>
    <tr><td>Sin superposición</td><td><code>turno.ocupaMismoHorario(otro)</code>: mismo médico, fecha y hora, y ninguno de los dos cancelado.</td></tr>
    <tr><td>Listados con contador</td><td>Un solo listado con dos filtros opcionales (día y médico): se puede ver un día, un médico o un médico en un día. Debajo, la cantidad.</td></tr>
    <tr><td>Estados (opcional)</td><td>Constantes en <code>Turno.ESTADOS</code> y un combo para cambiar el estado del turno elegido.</td></tr>
  </tbody>
</table>
<div class="note warn"><strong>¿Por qué no un <code>UNIQUE (medico, fecha, hora)</code>?</strong> Porque un turno <em>cancelado</em> tiene que liberar el horario para otro paciente, y la fila cancelada sigue en la tabla. La regla se controla con una consulta que ignora los cancelados.</div>`,
    uml: {
      label: 'Diagrama de clases de los turnos médicos',
      classes: [
        { id: 'T', name: 'Turno', x: 10, y: 10, attrs: ['+ MEDICOS: String[] {static}', '+ ESTADOS: String[] {static}', '- id: int', '- dni: int', '- paciente: String', '- medico: String', '- fecha: LocalDate', '- hora: LocalTime', '- estado: String'], methods: ['+ ocupaMismoHorario(otro: Turno): boolean', '+ cambiarEstado(nuevo: String): void', '+ isCancelado(): boolean'] },
        { id: 'A', name: 'Agenda', x: 430, y: 10, attrs: ['- turnos: ArrayList<Turno>'], methods: ['+ sacarTurno(t: Turno): void', '+ cambiarEstado(t: Turno, estado: String): void', '+ listar(fecha, medico): ArrayList<Turno>'] }
      ],
      rels: [{ from: 'T', to: 'A', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VAgenda', ctrl: 'ControladorAgenda', modelo: 'Agenda', dao: 'TurnoDAO', entidad: 'Turno' },
    demo: 'turnosMedicos',
    res1: {
      intro: html`<p>El control de fecha pasada está en <code>Agenda.sacarTurno</code> y no en el constructor de <code>Turno</code>: si estuviera en el constructor, no se podrían leer de la base los turnos de días anteriores. Médico, hora y estado se eligen con combos.</p>`,
      files: [
        ['Turno.java', J`
import java.time.LocalDate;
import java.time.LocalTime;

public class Turno {
    public static final String[] MEDICOS = { "Dra. Paz", "Dr. Romero", "Dra. Salas" };
    public static final String[] ESTADOS = { "RESERVADO", "CANCELADO", "PRESENTE", "ATENDIDO" };
    public static final LocalTime PRIMER_TURNO = LocalTime.of(8, 0);
    public static final LocalTime ULTIMO_TURNO = LocalTime.of(19, 30);

    private int id;                      // lo usa la resolución con base de datos
    private int dni;
    private String paciente;
    private String medico;
    private LocalDate fecha;
    private LocalTime hora;
    private String estado;

    public Turno(int id, int dni, String paciente, String medico, LocalDate fecha, LocalTime hora, String estado) {
        if (dni < 1000000 || dni > 99999999) throw new IllegalArgumentException("El DNI tiene que tener 7 u 8 dígitos");
        if (paciente == null || paciente.trim().isEmpty()) throw new IllegalArgumentException("Falta el nombre del paciente");
        if (medico == null) throw new IllegalArgumentException("Falta el médico");
        if (fecha == null || hora == null) throw new IllegalArgumentException("Faltan la fecha o la hora");
        if (hora.isBefore(PRIMER_TURNO) || hora.isAfter(ULTIMO_TURNO) || hora.getMinute() % 30 != 0) {
            throw new IllegalArgumentException("Los turnos son cada media hora, de " + PRIMER_TURNO + " a " + ULTIMO_TURNO);
        }
        this.id = id;
        this.dni = dni;
        this.paciente = paciente.trim();
        this.medico = medico;
        this.fecha = fecha;
        this.hora = hora;
        cambiarEstado(estado);
    }

    public void cambiarEstado(String nuevo) {
        for (String e : ESTADOS) {
            if (e.equals(nuevo)) {
                estado = nuevo;
                return;
            }
        }
        throw new IllegalArgumentException("Estado inválido: " + nuevo);
    }

    public boolean isCancelado() { return estado.equals("CANCELADO"); }

    // Mismo médico, mismo día y misma hora, sin contar los cancelados
    public boolean ocupaMismoHorario(Turno otro) {
        return !isCancelado() && !otro.isCancelado()
                && medico.equals(otro.medico) && fecha.equals(otro.fecha) && hora.equals(otro.hora);
    }

    public int getId() { return id; }
    public int getDni() { return dni; }
    public String getPaciente() { return paciente; }
    public String getMedico() { return medico; }
    public LocalDate getFecha() { return fecha; }
    public LocalTime getHora() { return hora; }
    public String getEstado() { return estado; }
}`],
        ['Agenda.java', J`
import java.time.LocalDate;
import java.util.ArrayList;

public class Agenda {
    private ArrayList<Turno> turnos = new ArrayList<>();

    public void sacarTurno(Turno t) {
        if (t.getFecha().isBefore(LocalDate.now())) throw new IllegalArgumentException("No se pueden dar turnos en fechas pasadas");
        controlarHorario(t);
        turnos.add(t);
    }

    // Si un turno cancelado vuelve a estar activo, su horario tiene que seguir libre
    public void cambiarEstado(Turno t, String estado) {
        if (t.isCancelado() && !estado.equals("CANCELADO")) {
            Turno reactivado = new Turno(0, t.getDni(), t.getPaciente(), t.getMedico(), t.getFecha(), t.getHora(), estado);
            controlarHorario(reactivado);
        }
        t.cambiarEstado(estado);
    }

    private void controlarHorario(Turno t) {
        for (Turno x : turnos) {
            if (x != t && x.ocupaMismoHorario(t)) {
                throw new IllegalArgumentException(t.getMedico() + " ya tiene un turno el " + t.getFecha() + " a las " + t.getHora());
            }
        }
    }

    // fecha o medico en null: no filtran
    public ArrayList<Turno> listar(LocalDate fecha, String medico) {
        ArrayList<Turno> r = new ArrayList<>();
        for (Turno t : turnos) {
            if (fecha != null && !t.getFecha().equals(fecha)) continue;
            if (medico != null && !t.getMedico().equals(medico)) continue;
            r.add(t);
        }
        r.sort((a, b) -> {
            int c = a.getFecha().compareTo(b.getFecha());
            return c != 0 ? c : a.getHora().compareTo(b.getHora());
        });
        return r;
    }
}`],
        ['VentanaAgenda.java', J`
import java.awt.*;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaAgenda extends JFrame {
    private Agenda agenda = new Agenda();
    private ArrayList<Turno> mostrados = new ArrayList<>();

    private JTextField txtDni = new JTextField(8);
    private JTextField txtPaciente = new JTextField(12);
    private JComboBox<String> cboMedico = new JComboBox<>(Turno.MEDICOS);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JComboBox<LocalTime> cboHora = new JComboBox<>();
    private JButton btnSacar = new JButton("Sacar turno");
    private JTextField txtFiltroFecha = new JTextField(9);
    private JComboBox<String> cboFiltroMedico = new JComboBox<>();
    private JButton btnListar = new JButton("Listar");
    private JComboBox<String> cboEstado = new JComboBox<>(Turno.ESTADOS);
    private JButton btnEstado = new JButton("Cambiar estado");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Fecha", "Hora", "Médico", "DNI", "Paciente", "Estado" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblCantidad = new JLabel(" ");

    public VentanaAgenda() {
        super("Turnos médicos");
        for (LocalTime h = Turno.PRIMER_TURNO; !h.isAfter(Turno.ULTIMO_TURNO); h = h.plusMinutes(30)) cboHora.addItem(h);
        cboFiltroMedico.addItem("Todos");
        for (String m : Turno.MEDICOS) cboFiltroMedico.addItem(m);

        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("DNI")); form.add(txtDni);
        form.add(new JLabel("Paciente")); form.add(txtPaciente);
        form.add(cboMedico);
        form.add(new JLabel("Fecha")); form.add(txtFecha);
        form.add(cboHora); form.add(btnSacar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Día (vacío = todos)")); abajo.add(txtFiltroFecha);
        abajo.add(cboFiltroMedico); abajo.add(btnListar); abajo.add(lblCantidad);
        abajo.add(new JLabel("   Turno elegido:")); abajo.add(cboEstado); abajo.add(btnEstado);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnSacar.addActionListener(e -> sacar());
        btnListar.addActionListener(e -> listar());
        btnEstado.addActionListener(e -> cambiarEstado());
        setSize(1000, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void sacar() {
        try {
            agenda.sacarTurno(new Turno(0, Integer.parseInt(txtDni.getText().trim()), txtPaciente.getText(),
                    (String) cboMedico.getSelectedItem(), LocalDate.parse(txtFecha.getText().trim()),
                    (LocalTime) cboHora.getSelectedItem(), "RESERVADO"));
            txtDni.setText("");
            txtPaciente.setText("");
            listar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El DNI tiene que ser un número");
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void cambiarEstado() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) {
            JOptionPane.showMessageDialog(this, "Elegí un turno de la tabla");
            return;
        }
        try {
            agenda.cambiarEstado(mostrados.get(fila), (String) cboEstado.getSelectedItem());
            listar();
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void listar() {
        LocalDate fecha = null;
        String texto = txtFiltroFecha.getText().trim();
        try {
            if (!texto.isEmpty()) fecha = LocalDate.parse(texto);
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha del filtro va como aaaa-mm-dd");
            return;
        }
        String medico = cboFiltroMedico.getSelectedIndex() == 0 ? null : (String) cboFiltroMedico.getSelectedItem();
        mostrados = agenda.listar(fecha, medico);
        modelo.setRowCount(0);
        for (Turno t : mostrados) {
            modelo.addRow(new Object[] { t.getFecha(), t.getHora(), t.getMedico(), t.getDni(), t.getPaciente(), t.getEstado() });
        }
        lblCantidad.setText(mostrados.size() + " turnos");
    }
}`],
        main1('VentanaAgenda')
      ]
    },
    res2: {
      intro: html`<p><code>Turno</code> es la de la resolución 1. La hora se guarda en una columna <code>TIME</code> (<code>Time.valueOf(localTime)</code> para grabar, <code>rs.getTime(...).toLocalTime()</code> para leer). El listado arma el <code>WHERE</code> según los filtros que se usaron.</p>`,
      files: [
        ['turnos.sql', J`
CREATE DATABASE turnos;
USE turnos;

CREATE TABLE turnos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dni INT NOT NULL,
    paciente VARCHAR(60) NOT NULL,
    medico VARCHAR(40) NOT NULL,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    estado VARCHAR(10) NOT NULL DEFAULT 'RESERVADO'
    -- sin UNIQUE (medico, fecha, hora): un turno cancelado libera el horario
);`],
        conexion('turnos'),
        ['TurnoDAO.java', J`
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;

public class TurnoDAO {

    public void insertar(Turno t) throws SQLException {
        String sql = "INSERT INTO turnos (dni, paciente, medico, fecha, hora, estado) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setInt(1, t.getDni());
            ps.setString(2, t.getPaciente());
            ps.setString(3, t.getMedico());
            ps.setDate(4, Date.valueOf(t.getFecha()));
            ps.setTime(5, Time.valueOf(t.getHora()));
            ps.setString(6, t.getEstado());
            ps.executeUpdate();
        }
    }

    // Turnos activos (no cancelados) de ese médico, día y hora, sin contar el turno con ese id
    public int contarOcupados(Turno t) throws SQLException {
        String sql = "SELECT COUNT(*) FROM turnos WHERE medico = ? AND fecha = ? AND hora = ? AND estado <> 'CANCELADO' AND id <> ?";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, t.getMedico());
            ps.setDate(2, Date.valueOf(t.getFecha()));
            ps.setTime(3, Time.valueOf(t.getHora()));
            ps.setInt(4, t.getId());
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public void actualizarEstado(int id, String estado) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE turnos SET estado = ? WHERE id = ?")) {
            ps.setString(1, estado);
            ps.setInt(2, id);
            ps.executeUpdate();
        }
    }

    // fecha o medico en null: no filtran
    public ArrayList<Turno> listar(LocalDate fecha, String medico) throws SQLException {
        String sql = "SELECT * FROM turnos WHERE 1 = 1";
        ArrayList<Object> valores = new ArrayList<>();
        if (fecha != null) { sql += " AND fecha = ?"; valores.add(Date.valueOf(fecha)); }
        if (medico != null) { sql += " AND medico = ?"; valores.add(medico); }
        sql += " ORDER BY fecha, hora";
        ArrayList<Turno> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            for (int i = 0; i < valores.size(); i++) ps.setObject(i + 1, valores.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lista.add(new Turno(rs.getInt("id"), rs.getInt("dni"), rs.getString("paciente"), rs.getString("medico"),
                            rs.getDate("fecha").toLocalDate(), rs.getTime("hora").toLocalTime(), rs.getString("estado")));
                }
            }
        }
        return lista;
    }
}`],
        ['Agenda.java', J`
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;

public class Agenda {
    private TurnoDAO dao = new TurnoDAO();

    public void sacarTurno(Turno t) throws SQLException {
        if (t.getFecha().isBefore(LocalDate.now())) throw new IllegalArgumentException("No se pueden dar turnos en fechas pasadas");
        controlarHorario(t);
        dao.insertar(t);
    }

    public void cambiarEstado(Turno t, String estado) throws SQLException {
        if (t.isCancelado() && !estado.equals("CANCELADO")) controlarHorario(t);    // vuelve a ocupar el horario
        t.cambiarEstado(estado);
        dao.actualizarEstado(t.getId(), estado);
    }

    private void controlarHorario(Turno t) throws SQLException {
        if (dao.contarOcupados(t) > 0) {
            throw new IllegalArgumentException(t.getMedico() + " ya tiene un turno el " + t.getFecha() + " a las " + t.getHora());
        }
    }

    public ArrayList<Turno> listar(LocalDate fecha, String medico) throws SQLException { return dao.listar(fecha, medico); }
}`],
        ['VAgenda.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VAgenda extends JFrame {
    private JTextField txtDni = new JTextField(8);
    private JTextField txtPaciente = new JTextField(12);
    private JComboBox<String> cboMedico = new JComboBox<>(Turno.MEDICOS);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JComboBox<LocalTime> cboHora = new JComboBox<>();
    private JButton btnSacar = new JButton("Sacar turno");
    private JTextField txtFiltroFecha = new JTextField(9);
    private JComboBox<String> cboFiltroMedico = new JComboBox<>();
    private JButton btnListar = new JButton("Listar");
    private JComboBox<String> cboEstado = new JComboBox<>(Turno.ESTADOS);
    private JButton btnEstado = new JButton("Cambiar estado");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Fecha", "Hora", "Médico", "DNI", "Paciente", "Estado" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblCantidad = new JLabel(" ");
    private ArrayList<Turno> mostrados = new ArrayList<>();

    public VAgenda() {
        super("Turnos médicos (MVC)");
        for (LocalTime h = Turno.PRIMER_TURNO; !h.isAfter(Turno.ULTIMO_TURNO); h = h.plusMinutes(30)) cboHora.addItem(h);
        cboFiltroMedico.addItem("Todos");
        for (String m : Turno.MEDICOS) cboFiltroMedico.addItem(m);
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("DNI")); form.add(txtDni);
        form.add(new JLabel("Paciente")); form.add(txtPaciente);
        form.add(cboMedico);
        form.add(new JLabel("Fecha")); form.add(txtFecha);
        form.add(cboHora); form.add(btnSacar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Día (vacío = todos)")); abajo.add(txtFiltroFecha);
        abajo.add(cboFiltroMedico); abajo.add(btnListar); abajo.add(lblCantidad);
        abajo.add(new JLabel("   Turno elegido:")); abajo.add(cboEstado); abajo.add(btnEstado);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnSacar.setActionCommand("SACAR");
        btnListar.setActionCommand("LISTAR");
        btnEstado.setActionCommand("ESTADO");
        setSize(1000, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getDni() { return txtDni.getText().trim(); }
    public String getPaciente() { return txtPaciente.getText(); }
    public String getMedico() { return (String) cboMedico.getSelectedItem(); }
    public String getFecha() { return txtFecha.getText().trim(); }
    public LocalTime getHora() { return (LocalTime) cboHora.getSelectedItem(); }
    public String getFiltroFecha() { return txtFiltroFecha.getText().trim(); }
    public String getFiltroMedico() { return cboFiltroMedico.getSelectedIndex() == 0 ? null : (String) cboFiltroMedico.getSelectedItem(); }
    public String getEstado() { return (String) cboEstado.getSelectedItem(); }
    public Turno getElegido() {
        int fila = tabla.getSelectedRow();
        return fila == -1 ? null : mostrados.get(fila);
    }

    public void setControlador(ActionListener c) {
        btnSacar.addActionListener(c);
        btnListar.addActionListener(c);
        btnEstado.addActionListener(c);
    }

    public void mostrar(ArrayList<Turno> lista) {
        mostrados = lista;
        modelo.setRowCount(0);
        for (Turno t : lista) {
            modelo.addRow(new Object[] { t.getFecha(), t.getHora(), t.getMedico(), t.getDni(), t.getPaciente(), t.getEstado() });
        }
        lblCantidad.setText(lista.size() + " turnos");
    }

    public void limpiar() {
        txtDni.setText("");
        txtPaciente.setText("");
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorAgenda.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class ControladorAgenda implements ActionListener {
    private Agenda modelo;
    private VAgenda vista;

    public ControladorAgenda(Agenda modelo, VAgenda vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        listar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "SACAR":
                    modelo.sacarTurno(new Turno(0, Integer.parseInt(vista.getDni()), vista.getPaciente(), vista.getMedico(),
                            LocalDate.parse(vista.getFecha()), vista.getHora(), "RESERVADO"));
                    vista.limpiar();
                    break;
                case "ESTADO":
                    Turno t = vista.getElegido();
                    if (t == null) { vista.error("Elegí un turno de la tabla"); return; }
                    modelo.cambiarEstado(t, vista.getEstado());
                    break;
            }
            listar();
        } catch (NumberFormatException ex) {
            vista.error("El DNI tiene que ser un número");
        } catch (DateTimeParseException ex) {
            vista.error("La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void listar() {
        try {
            LocalDate fecha = vista.getFiltroFecha().isEmpty() ? null : LocalDate.parse(vista.getFiltroFecha());
            vista.mostrar(modelo.listar(fecha, vista.getFiltroMedico()));
        } catch (DateTimeParseException ex) {
            vista.error("La fecha del filtro va como aaaa-mm-dd");
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VAgenda', 'ControladorAgenda', 'Agenda')
      ]
    },
    tips: html`<ul>
<li>«Validar antes de grabar» se cumple poniendo las validaciones en el <strong>constructor</strong>: si un dato está mal, el objeto ni siquiera se crea, y nunca llega a la lista ni a la base.</li>
<li>Usar combos para médico, hora y estado elimina de raíz muchos errores de carga.</li>
<li>Un <code>WHERE 1 = 1</code> permite agregar cada filtro con <code>AND …</code> sin preguntar si es el primero. Los valores van en una lista y se cargan con <code>setObject</code>, en el mismo orden.</li>
<li>Comparar horas: <code>LocalTime</code> tiene <code>isBefore</code>, <code>isAfter</code>, <code>equals</code> y <code>plusMinutes</code>.</li></ul>`
  });
})();
