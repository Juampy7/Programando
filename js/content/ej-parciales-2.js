/* Ejercicios de parcial (2.ª parte): rifas, servicio técnico y quincho.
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

  // ===================================================================== Rifas
  PDP.ejercicios.push({
    id: 'rifas', tipo: 'parcial', n: 4,
    title: 'Venta de rifas',
    sub: 'Quién compró cada número, modificar y eliminar desde la grilla, y sorteo de tres ganadores sin repetir.',
    conceptos: ['Encapsulamiento', 'Validación', 'ArrayList', 'Collections.shuffle', 'JTable', 'Selección de fila', 'MVC', 'ORDER BY RAND()'],
    enunciado: html`
<p>Sistema de venta de rifas.</p>
<ul>
  <li>Se registra quién compra cada número.</li>
  <li>Permite eliminar o modificar los datos del comprador del número.</li>
  <li>Permite sortear e indicar quiénes son los ganadores del 1.º al 3.º puesto, sin repetidos.</li>
</ul>`,
    analisis: html`
<p>El enunciado es corto: los datos y las reglas los tiene que decidir quien lo resuelve. Hay que dejarlos <strong>escritos</strong>.</p>
<div class="note"><strong>Supuestos.</strong> La rifa tiene los números del 1 al 100. Del comprador se guardan el nombre y el teléfono. Cada número se vende una sola vez. Para sortear tiene que haber al menos tres números vendidos (si hay menos, no se pueden repartir tres premios distintos).</div>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Quién compra cada número</td><td>Clase <code>Venta</code>: número, comprador y teléfono, validados en el constructor.</td></tr>
    <tr><td>Un número no se vende dos veces</td><td><code>Rifa.vender</code> busca el número antes de agregar. En la base, el número es la <strong>clave primaria</strong>.</td></tr>
    <tr><td>Modificar y eliminar</td><td>Al elegir una fila, sus datos pasan al formulario. <em>Modificar</em> reemplaza los datos del comprador de ese número; <em>Eliminar</em> lo libera.</td></tr>
    <tr><td>Sortear sin repetidos</td><td>Se mezcla una <strong>copia</strong> de la lista de ventas (<code>Collections.shuffle</code>) y se toman las tres primeras: como cada venta aparece una vez, no se pueden repetir. En SQL: <code>ORDER BY RAND() LIMIT 3</code>.</td></tr>
  </tbody>
</table>
<div class="note warn"><strong>¿«Sin repetidos» se refiere a los números o a las personas?</strong> Con la solución de arriba no se repiten los <em>números</em>. Si una persona compró varios números, podría ganar dos premios. Si la cátedra quiere que una persona gane una sola vez, al recorrer la lista mezclada hay que saltear a los compradores que ya ganaron (está en «Para el parcial»).</div>`,
    uml: {
      label: 'Diagrama de clases de la rifa',
      classes: [
        { id: 'V', name: 'Venta', x: 10, y: 10, attrs: ['+ CANTIDAD_NUMEROS: int = 100 {static}', '- numero: int', '- comprador: String', '- telefono: String'], methods: ['+ Venta(numero, comprador, telefono)', '+ getters'] },
        { id: 'R', name: 'Rifa', x: 400, y: 10, attrs: ['+ PREMIOS: int = 3 {static}', '- ventas: ArrayList<Venta>'], methods: ['+ vender(v: Venta): void', '+ modificar(v: Venta): void', '+ eliminar(numero: int): void', '+ listar(): ArrayList<Venta>', '+ sortear(): ArrayList<Venta>'] }
      ],
      rels: [{ from: 'V', to: 'R', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VRifa', ctrl: 'ControladorRifa', modelo: 'Rifa', dao: 'VentaDAO', entidad: 'Venta' },
    demo: 'rifas',
    res1: {
      intro: html`<p><code>Rifa</code> guarda las ventas y tiene toda la lógica: la ventana solo lee el formulario, llama a la rifa y muestra. Elegir una fila carga sus datos en el formulario con un <code>ListSelectionListener</code>.</p>`,
      files: [
        ['Venta.java', J`
public class Venta {
    public static final int CANTIDAD_NUMEROS = 100;

    private int numero;
    private String comprador;
    private String telefono;

    public Venta(int numero, String comprador, String telefono) {
        if (numero < 1 || numero > CANTIDAD_NUMEROS) {
            throw new IllegalArgumentException("Los números van del 1 al " + CANTIDAD_NUMEROS);
        }
        if (comprador == null || comprador.trim().isEmpty()) throw new IllegalArgumentException("Falta el comprador");
        this.numero = numero;
        this.comprador = comprador.trim();
        this.telefono = telefono == null ? "" : telefono.trim();
    }

    public int getNumero() { return numero; }
    public String getComprador() { return comprador; }
    public String getTelefono() { return telefono; }
}`],
        ['Rifa.java', J`
import java.util.ArrayList;
import java.util.Collections;

public class Rifa {
    public static final int PREMIOS = 3;

    private ArrayList<Venta> ventas = new ArrayList<>();

    private Venta buscar(int numero) {
        for (Venta v : ventas) {
            if (v.getNumero() == numero) return v;
        }
        return null;
    }

    public void vender(Venta v) {
        if (buscar(v.getNumero()) != null) throw new IllegalArgumentException("El número " + v.getNumero() + " ya está vendido");
        ventas.add(v);
    }

    // Reemplaza los datos del comprador de ese número
    public void modificar(Venta v) {
        Venta vieja = buscar(v.getNumero());
        if (vieja == null) throw new IllegalArgumentException("El número " + v.getNumero() + " no está vendido");
        ventas.set(ventas.indexOf(vieja), v);
    }

    public void eliminar(int numero) {
        Venta v = buscar(numero);
        if (v == null) throw new IllegalArgumentException("El número " + numero + " no está vendido");
        ventas.remove(v);
    }

    public ArrayList<Venta> listar() {
        ArrayList<Venta> copia = new ArrayList<>(ventas);
        copia.sort((a, b) -> a.getNumero() - b.getNumero());
        return copia;
    }

    // Mezcla una copia de las ventas y toma las primeras: cada número aparece una sola vez, no hay repetidos
    public ArrayList<Venta> sortear() {
        if (ventas.size() < PREMIOS) {
            throw new IllegalStateException("Para sortear hacen falta al menos " + PREMIOS + " números vendidos");
        }
        ArrayList<Venta> mezcla = new ArrayList<>(ventas);
        Collections.shuffle(mezcla);
        return new ArrayList<>(mezcla.subList(0, PREMIOS));
    }
}`],
        ['VentanaRifa.java', J`
import java.awt.*;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaRifa extends JFrame {
    private Rifa rifa = new Rifa();

    private JTextField txtNumero = new JTextField(4);
    private JTextField txtComprador = new JTextField(14);
    private JTextField txtTelefono = new JTextField(10);
    private JButton btnVender = new JButton("Vender");
    private JButton btnModificar = new JButton("Modificar");
    private JButton btnEliminar = new JButton("Eliminar");
    private JButton btnSortear = new JButton("Sortear");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Número", "Comprador", "Teléfono" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblGanadores = new JLabel("Todavía no se sorteó");

    public VentanaRifa() {
        super("Venta de rifas");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Número")); form.add(txtNumero);
        form.add(new JLabel("Comprador")); form.add(txtComprador);
        form.add(new JLabel("Teléfono")); form.add(txtTelefono);
        form.add(btnVender); form.add(btnModificar); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnSortear); abajo.add(lblGanadores);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnVender.addActionListener(e -> vender());
        btnModificar.addActionListener(e -> modificar());
        btnEliminar.addActionListener(e -> eliminar());
        btnSortear.addActionListener(e -> sortear());
        // Al elegir una fila, sus datos pasan al formulario
        tabla.getSelectionModel().addListSelectionListener(e -> cargarFila());
        setSize(860, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private Venta leerFormulario() {
        return new Venta(Integer.parseInt(txtNumero.getText().trim()), txtComprador.getText(), txtTelefono.getText());
    }

    private void vender() {
        try {
            rifa.vender(leerFormulario());
            limpiar();
            mostrar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El número tiene que ser un entero");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void modificar() {
        try {
            rifa.modificar(leerFormulario());
            limpiar();
            mostrar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El número tiene que ser un entero");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void eliminar() {
        try {
            int numero = Integer.parseInt(txtNumero.getText().trim());
            int r = JOptionPane.showConfirmDialog(this, "¿Eliminar la venta del número " + numero + "?", "Confirmar", JOptionPane.YES_NO_OPTION);
            if (r == JOptionPane.YES_OPTION) {
                rifa.eliminar(numero);
                limpiar();
                mostrar();
            }
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Elegí una fila o escribí el número");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void sortear() {
        try {
            ArrayList<Venta> g = rifa.sortear();
            String texto = "";
            for (int i = 0; i < g.size(); i++) {
                texto += (i + 1) + "º: N.º " + g.get(i).getNumero() + " (" + g.get(i).getComprador() + ")   ";
            }
            lblGanadores.setText(texto);
        } catch (IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void cargarFila() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) return;
        txtNumero.setText(modelo.getValueAt(fila, 0).toString());
        txtComprador.setText(modelo.getValueAt(fila, 1).toString());
        txtTelefono.setText(modelo.getValueAt(fila, 2).toString());
    }

    private void mostrar() {
        modelo.setRowCount(0);
        for (Venta v : rifa.listar()) {
            modelo.addRow(new Object[] { v.getNumero(), v.getComprador(), v.getTelefono() });
        }
    }

    private void limpiar() {
        txtNumero.setText("");
        txtComprador.setText("");
        txtTelefono.setText("");
    }
}`],
        main1('VentanaRifa')
      ]
    },
    res2: {
      intro: html`<p><code>Venta</code> es la de la resolución 1. El número es la <strong>clave primaria</strong> de la tabla: si se intenta vender dos veces, la base rechaza el <code>INSERT</code>. Para modificar y eliminar, <code>executeUpdate()</code> devuelve cuántas filas cambió: si es 0, ese número no estaba vendido. El sorteo lo hace la base con <code>ORDER BY RAND() LIMIT 3</code>.</p>`,
      files: [
        ['rifas.sql', J`
CREATE DATABASE rifas;
USE rifas;

CREATE TABLE ventas (
    numero INT PRIMARY KEY,             -- un número se vende una sola vez
    comprador VARCHAR(60) NOT NULL,
    telefono VARCHAR(30)
);`],
        conexion('rifas'),
        ['VentaDAO.java', J`
import java.sql.*;
import java.util.ArrayList;

public class VentaDAO {

    public void insertar(Venta v) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("INSERT INTO ventas (numero, comprador, telefono) VALUES (?, ?, ?)")) {
            ps.setInt(1, v.getNumero());
            ps.setString(2, v.getComprador());
            ps.setString(3, v.getTelefono());
            ps.executeUpdate();
        }
    }

    // Devuelve la cantidad de filas modificadas: 0 si el número no estaba vendido
    public int actualizar(Venta v) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE ventas SET comprador = ?, telefono = ? WHERE numero = ?")) {
            ps.setString(1, v.getComprador());
            ps.setString(2, v.getTelefono());
            ps.setInt(3, v.getNumero());
            return ps.executeUpdate();
        }
    }

    public int borrar(int numero) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("DELETE FROM ventas WHERE numero = ?")) {
            ps.setInt(1, numero);
            return ps.executeUpdate();
        }
    }

    public ArrayList<Venta> listar() throws SQLException {
        return consultar("SELECT * FROM ventas ORDER BY numero");
    }

    // La base elige al azar: ORDER BY RAND() mezcla las filas y LIMIT se queda con las primeras
    public ArrayList<Venta> sortear(int cantidad) throws SQLException {
        return consultar("SELECT * FROM ventas ORDER BY RAND() LIMIT " + cantidad);
    }

    private ArrayList<Venta> consultar(String sql) throws SQLException {
        ArrayList<Venta> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener();
             Statement st = con.createStatement();
             ResultSet rs = st.executeQuery(sql)) {
            while (rs.next()) {
                lista.add(new Venta(rs.getInt("numero"), rs.getString("comprador"), rs.getString("telefono")));
            }
        }
        return lista;
    }
}`],
        ['Rifa.java', J`
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.ArrayList;

public class Rifa {
    public static final int PREMIOS = 3;

    private VentaDAO dao = new VentaDAO();

    public void vender(Venta v) throws SQLException {
        try {
            dao.insertar(v);
        } catch (SQLIntegrityConstraintViolationException ex) {      // clave primaria repetida
            throw new IllegalArgumentException("El número " + v.getNumero() + " ya está vendido");
        }
    }

    public void modificar(Venta v) throws SQLException {
        if (dao.actualizar(v) == 0) throw new IllegalArgumentException("El número " + v.getNumero() + " no está vendido");
    }

    public void eliminar(int numero) throws SQLException {
        if (dao.borrar(numero) == 0) throw new IllegalArgumentException("El número " + numero + " no está vendido");
    }

    public ArrayList<Venta> listar() throws SQLException { return dao.listar(); }

    public ArrayList<Venta> sortear() throws SQLException {
        ArrayList<Venta> ganadores = dao.sortear(PREMIOS);
        if (ganadores.size() < PREMIOS) {
            throw new IllegalStateException("Para sortear hacen falta al menos " + PREMIOS + " números vendidos");
        }
        return ganadores;
    }
}`],
        ['VRifa.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VRifa extends JFrame {
    private JTextField txtNumero = new JTextField(4);
    private JTextField txtComprador = new JTextField(14);
    private JTextField txtTelefono = new JTextField(10);
    private JButton btnVender = new JButton("Vender");
    private JButton btnModificar = new JButton("Modificar");
    private JButton btnEliminar = new JButton("Eliminar");
    private JButton btnSortear = new JButton("Sortear");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Número", "Comprador", "Teléfono" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblGanadores = new JLabel("Todavía no se sorteó");

    public VRifa() {
        super("Venta de rifas (MVC)");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Número")); form.add(txtNumero);
        form.add(new JLabel("Comprador")); form.add(txtComprador);
        form.add(new JLabel("Teléfono")); form.add(txtTelefono);
        form.add(btnVender); form.add(btnModificar); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnSortear); abajo.add(lblGanadores);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnVender.setActionCommand("VENDER");
        btnModificar.setActionCommand("MODIFICAR");
        btnEliminar.setActionCommand("ELIMINAR");
        btnSortear.setActionCommand("SORTEAR");
        // Pasar la fila elegida al formulario es trabajo de la vista: no hay lógica de negocio
        tabla.getSelectionModel().addListSelectionListener(e -> {
            int fila = tabla.getSelectedRow();
            if (fila == -1) return;
            txtNumero.setText(modelo.getValueAt(fila, 0).toString());
            txtComprador.setText(modelo.getValueAt(fila, 1).toString());
            txtTelefono.setText(modelo.getValueAt(fila, 2).toString());
        });
        setSize(860, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getNumero() { return txtNumero.getText().trim(); }
    public String getComprador() { return txtComprador.getText(); }
    public String getTelefono() { return txtTelefono.getText(); }

    public void setControlador(ActionListener c) {
        btnVender.addActionListener(c);
        btnModificar.addActionListener(c);
        btnEliminar.addActionListener(c);
        btnSortear.addActionListener(c);
    }

    public void mostrar(ArrayList<Venta> lista) {
        modelo.setRowCount(0);
        for (Venta v : lista) modelo.addRow(new Object[] { v.getNumero(), v.getComprador(), v.getTelefono() });
    }

    public void mostrarGanadores(ArrayList<Venta> g) {
        String texto = "";
        for (int i = 0; i < g.size(); i++) {
            texto += (i + 1) + "º: N.º " + g.get(i).getNumero() + " (" + g.get(i).getComprador() + ")   ";
        }
        lblGanadores.setText(texto);
    }

    public boolean confirmar(String mensaje) {
        return JOptionPane.showConfirmDialog(this, mensaje, "Confirmar", JOptionPane.YES_NO_OPTION) == JOptionPane.YES_OPTION;
    }

    public void limpiar() {
        txtNumero.setText("");
        txtComprador.setText("");
        txtTelefono.setText("");
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorRifa.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;

public class ControladorRifa implements ActionListener {
    private Rifa modelo;
    private VRifa vista;

    public ControladorRifa(Rifa modelo, VRifa vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        refrescar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "VENDER":
                    modelo.vender(leer());
                    vista.limpiar();
                    break;
                case "MODIFICAR":
                    modelo.modificar(leer());
                    vista.limpiar();
                    break;
                case "ELIMINAR":
                    int numero = Integer.parseInt(vista.getNumero());
                    if (vista.confirmar("¿Eliminar la venta del número " + numero + "?")) {
                        modelo.eliminar(numero);
                        vista.limpiar();
                    }
                    break;
                case "SORTEAR":
                    vista.mostrarGanadores(modelo.sortear());
                    break;
            }
            refrescar();
        } catch (NumberFormatException ex) {
            vista.error("El número tiene que ser un entero");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private Venta leer() {
        return new Venta(Integer.parseInt(vista.getNumero()), vista.getComprador(), vista.getTelefono());
    }

    private void refrescar() {
        try {
            vista.mostrar(modelo.listar());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VRifa', 'ControladorRifa', 'Rifa')
      ]
    },
    tips: html`<ul>
<li>Sortear «a mano», sin <code>shuffle</code>: elegir posiciones al azar con <code>Random</code> y descartar las que ya salieron.
${PDP.java`
ArrayList<Venta> ganadores = new ArrayList<>();
Random azar = new Random();
while (ganadores.size() < PREMIOS) {
    Venta v = ventas.get(azar.nextInt(ventas.size()));
    if (!ganadores.contains(v)) ganadores.add(v);   // sin repetidos
}`}
Si además una persona no puede ganar dos veces, en el <code>if</code> hay que revisar que ningún ganador tenga ese mismo comprador.</li>
<li>Sin el control de «al menos 3 vendidos», el bucle de arriba nunca termina: siempre validar antes de sortear.</li>
<li>Para modificar o borrar con SQL, el valor que devuelve <code>executeUpdate()</code> dice cuántas filas tocó: es la forma de saber si el número existía.</li></ul>`
  });

  // ===================================================================== Servicio técnico
  PDP.ejercicios.push({
    id: 'service', tipo: 'parcial', n: 5,
    title: 'Servicio técnico (service)',
    sub: 'Órdenes de reparación con presupuesto, aceptación o rechazo, cobro del diagnóstico, pagos y reportes.',
    conceptos: ['Estados de un objeto', 'Constantes', 'Reglas de negocio', 'ArrayList', 'JTable', 'Búsqueda', 'MVC', 'LIKE', 'UPDATE'],
    enunciado: html`
<p>Este tema apareció en dos parciales con redacciones distintas. La resolución cubre las dos.</p>
<p><b>Versión A.</b> Sistema de servicio técnico: reparación de equipos.</p>
<ul>
  <li>Registrar los datos del cliente, del equipo, el diagnóstico y el presupuesto.</li>
  <li>Permite registrar pagos y realizar reportes sobre los pagos realizados.</li>
</ul>
<p><b>Versión B.</b> Sistema para un service.</p>
<ul>
  <li>Registrar el equipo a reparar y los datos del cliente. Cargar el presupuesto.</li>
  <li>Si el cliente lo acepta, se cobra el presupuesto; si lo rechaza, se cobran $10000 por el diagnóstico.</li>
  <li>Listados. Operaciones de registro, carga de presupuesto y carga de aceptación o rechazo.</li>
  <li>Listado con suma de importes y búsqueda.</li>
</ul>`,
    analisis: html`
<p>La clave es ver que una orden de reparación <strong>pasa por estados</strong>, y que cada operación solo vale en algunos:</p>
<p class="center"><code>INGRESADO</code> → (cargar presupuesto) → <code>PRESUPUESTADO</code> → (responde el cliente) → <code>ACEPTADO</code> o <code>RECHAZADO</code> → (paga) → pagada</p>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Cliente y equipo</td><td>Clase <code>Orden</code>: número, cliente, teléfono, equipo y falla que cuenta el cliente.</td></tr>
    <tr><td>Diagnóstico y presupuesto</td><td><code>orden.cargarPresupuesto(diagnostico, monto)</code>. Solo si todavía no respondió el cliente.</td></tr>
    <tr><td>Aceptación o rechazo</td><td><code>orden.responder(acepta)</code>. Solo si está presupuestada.</td></tr>
    <tr><td>Qué se cobra</td><td><code>orden.getImporte()</code>: el presupuesto si aceptó, $10000 (constante <code>COSTO_DIAGNOSTICO</code>) si rechazó, 0 mientras no respondió.</td></tr>
    <tr><td>Registrar pagos</td><td><code>orden.pagar()</code>. Solo si ya hay algo para cobrar y no estaba pagada.</td></tr>
    <tr><td>Listado con búsqueda, suma y reporte de pagos</td><td>Buscar por cliente o equipo y filtrar (todas, pendientes de pago, pagadas). Debajo: cantidad, total a cobrar, cobrado y pendiente.</td></tr>
  </tbody>
</table>
<div class="note">Las reglas de los estados están <strong>dentro de <code>Orden</code></strong>: ninguna ventana ni DAO puede, por ejemplo, cobrar una orden que el cliente todavía no aceptó. Eso es encapsulamiento.</div>`,
    uml: {
      label: 'Diagrama de clases del servicio técnico',
      classes: [
        { id: 'O', name: 'Orden', x: 10, y: 10, attrs: ['+ COSTO_DIAGNOSTICO: double = 10000 {static}', '+ INGRESADO, PRESUPUESTADO: String {static}', '+ ACEPTADO, RECHAZADO: String {static}', '- numero: int', '- cliente, telefono: String', '- equipo, falla: String', '- diagnostico: String', '- presupuesto: double', '- estado: String', '- pagada: boolean'], methods: ['+ cargarPresupuesto(diag: String, monto: double): void', '+ responder(acepta: boolean): void', '+ pagar(): void', '+ getImporte(): double', '+ contiene(texto: String): boolean'] },
        { id: 'T', name: 'Taller', x: 470, y: 10, attrs: ['- ordenes: ArrayList<Orden>', '- ultimoNumero: int'], methods: ['+ registrar(cliente, tel, equipo, falla): Orden', '+ buscar(numero: int): Orden', '+ listar(texto, filtro): ArrayList<Orden>', '+ totales(lista): double[] {static}'] }
      ],
      rels: [{ from: 'O', to: 'T', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VTaller', ctrl: 'ControladorTaller', modelo: 'Taller', dao: 'OrdenDAO', entidad: 'Orden' },
    demo: 'service',
    res1: {
      intro: html`<p>La ventana tiene tres zonas: arriba, el alta de la orden; en el medio, las acciones sobre la orden <strong>elegida en la tabla</strong> (presupuesto, aceptó, rechazó, pagar); abajo, la búsqueda y el reporte.</p>`,
      files: [
        ['Orden.java', J`
public class Orden {
    public static final double COSTO_DIAGNOSTICO = 10000;
    public static final String INGRESADO = "INGRESADO";
    public static final String PRESUPUESTADO = "PRESUPUESTADO";
    public static final String ACEPTADO = "ACEPTADO";
    public static final String RECHAZADO = "RECHAZADO";

    private int numero;
    private String cliente;
    private String telefono;
    private String equipo;
    private String falla;                  // lo que cuenta el cliente al dejar el equipo
    private String diagnostico = "";
    private double presupuesto;
    private String estado = INGRESADO;
    private boolean pagada;

    public Orden(int numero, String cliente, String telefono, String equipo, String falla) {
        if (cliente == null || cliente.trim().isEmpty()) throw new IllegalArgumentException("Falta el cliente");
        if (equipo == null || equipo.trim().isEmpty()) throw new IllegalArgumentException("Falta el equipo");
        this.numero = numero;
        this.cliente = cliente.trim();
        this.telefono = telefono == null ? "" : telefono.trim();
        this.equipo = equipo.trim();
        this.falla = falla == null ? "" : falla.trim();
    }

    // Para reconstruir una orden que ya avanzó (la usa la resolución con base de datos)
    public Orden(int numero, String cliente, String telefono, String equipo, String falla,
                 String diagnostico, double presupuesto, String estado, boolean pagada) {
        this(numero, cliente, telefono, equipo, falla);
        this.diagnostico = diagnostico;
        this.presupuesto = presupuesto;
        this.estado = estado;
        this.pagada = pagada;
    }

    public void cargarPresupuesto(String diagnostico, double monto) {
        if (!estado.equals(INGRESADO) && !estado.equals(PRESUPUESTADO)) {
            throw new IllegalStateException("La orden " + numero + " ya fue " + estado.toLowerCase() + " por el cliente");
        }
        if (diagnostico == null || diagnostico.trim().isEmpty()) throw new IllegalArgumentException("Falta el diagnóstico");
        if (monto <= 0) throw new IllegalArgumentException("El presupuesto tiene que ser positivo");
        this.diagnostico = diagnostico.trim();
        this.presupuesto = monto;
        this.estado = PRESUPUESTADO;
    }

    public void responder(boolean acepta) {
        if (!estado.equals(PRESUPUESTADO)) throw new IllegalStateException("La orden " + numero + " no tiene un presupuesto pendiente de respuesta");
        estado = acepta ? ACEPTADO : RECHAZADO;
    }

    public void pagar() {
        if (getImporte() == 0) throw new IllegalStateException("La orden " + numero + " todavía no tiene nada para cobrar");
        if (pagada) throw new IllegalStateException("La orden " + numero + " ya está pagada");
        pagada = true;
    }

    // Si acepta se cobra el presupuesto; si rechaza, el diagnóstico
    public double getImporte() {
        if (estado.equals(ACEPTADO)) return presupuesto;
        if (estado.equals(RECHAZADO)) return COSTO_DIAGNOSTICO;
        return 0;
    }

    public boolean contiene(String texto) {
        String t = texto.trim().toLowerCase();
        return cliente.toLowerCase().contains(t) || equipo.toLowerCase().contains(t);
    }

    public int getNumero() { return numero; }
    public String getCliente() { return cliente; }
    public String getTelefono() { return telefono; }
    public String getEquipo() { return equipo; }
    public String getFalla() { return falla; }
    public String getDiagnostico() { return diagnostico; }
    public double getPresupuesto() { return presupuesto; }
    public String getEstado() { return estado; }
    public boolean isPagada() { return pagada; }
}`],
        ['Taller.java', J`
import java.util.ArrayList;

public class Taller {
    public static final String[] FILTROS = { "Todas", "Pendientes de pago", "Pagadas" };

    private ArrayList<Orden> ordenes = new ArrayList<>();
    private int ultimoNumero = 0;

    public Orden registrar(String cliente, String telefono, String equipo, String falla) {
        Orden o = new Orden(ultimoNumero + 1, cliente, telefono, equipo, falla);
        ordenes.add(o);
        ultimoNumero++;
        return o;
    }

    public Orden buscar(int numero) {
        for (Orden o : ordenes) {
            if (o.getNumero() == numero) return o;
        }
        throw new IllegalArgumentException("No existe la orden " + numero);
    }

    // texto: busca en cliente y equipo ("" = todas). filtro: una de las opciones de FILTROS
    public ArrayList<Orden> listar(String texto, String filtro) {
        ArrayList<Orden> r = new ArrayList<>();
        for (Orden o : ordenes) {
            if (!o.contiene(texto)) continue;
            boolean pendiente = o.getImporte() > 0 && !o.isPagada();
            if (filtro.equals(FILTROS[1]) && !pendiente) continue;
            if (filtro.equals(FILTROS[2]) && !o.isPagada()) continue;
            r.add(o);
        }
        return r;
    }

    // Reporte: { total a cobrar, cobrado, pendiente } de las órdenes de la lista
    public static double[] totales(ArrayList<Orden> lista) {
        double total = 0, cobrado = 0;
        for (Orden o : lista) {
            total += o.getImporte();
            if (o.isPagada()) cobrado += o.getImporte();
        }
        return new double[] { total, cobrado, total - cobrado };
    }
}`],
        ['VentanaTaller.java', J`
import java.awt.*;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaTaller extends JFrame {
    private Taller taller = new Taller();
    private ArrayList<Orden> mostradas = new ArrayList<>();

    private JTextField txtCliente = new JTextField(10), txtTelefono = new JTextField(8);
    private JTextField txtEquipo = new JTextField(10), txtFalla = new JTextField(14);
    private JButton btnRegistrar = new JButton("Registrar equipo");
    private JTextField txtDiagnostico = new JTextField(14), txtPresupuesto = new JTextField(7);
    private JButton btnPresupuesto = new JButton("Cargar presupuesto");
    private JButton btnAcepta = new JButton("Aceptó"), btnRechaza = new JButton("Rechazó");
    private JButton btnPagar = new JButton("Registrar pago");
    private JTextField txtBuscar = new JTextField(10);
    private JComboBox<String> cboFiltro = new JComboBox<>(Taller.FILTROS);
    private JButton btnListar = new JButton("Listar");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "N.º", "Cliente", "Equipo", "Diagnóstico", "Presupuesto", "Estado", "A cobrar", "Pagada" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblResumen = new JLabel(" ");

    public VentanaTaller() {
        super("Servicio técnico");
        JPanel alta = new JPanel(new FlowLayout(FlowLayout.LEFT));
        alta.add(new JLabel("Cliente")); alta.add(txtCliente);
        alta.add(new JLabel("Teléfono")); alta.add(txtTelefono);
        alta.add(new JLabel("Equipo")); alta.add(txtEquipo);
        alta.add(new JLabel("Falla")); alta.add(txtFalla);
        alta.add(btnRegistrar);
        JPanel acciones = new JPanel(new FlowLayout(FlowLayout.LEFT));
        acciones.add(new JLabel("Orden elegida →  Diagnóstico")); acciones.add(txtDiagnostico);
        acciones.add(new JLabel("$")); acciones.add(txtPresupuesto);
        acciones.add(btnPresupuesto); acciones.add(btnAcepta); acciones.add(btnRechaza); acciones.add(btnPagar);
        JPanel arriba = new JPanel(new GridLayout(2, 1));
        arriba.add(alta);
        arriba.add(acciones);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Buscar")); abajo.add(txtBuscar);
        abajo.add(cboFiltro); abajo.add(btnListar); abajo.add(lblResumen);
        add(arriba, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnRegistrar.addActionListener(e -> registrar());
        btnPresupuesto.addActionListener(e -> cargarPresupuesto());
        btnAcepta.addActionListener(e -> responder(true));
        btnRechaza.addActionListener(e -> responder(false));
        btnPagar.addActionListener(e -> pagar());
        btnListar.addActionListener(e -> mostrar());
        setSize(1000, 460);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void registrar() {
        try {
            Orden o = taller.registrar(txtCliente.getText(), txtTelefono.getText(), txtEquipo.getText(), txtFalla.getText());
            JOptionPane.showMessageDialog(this, "Se registró la orden N.º " + o.getNumero());
            for (JTextField t : new JTextField[] { txtCliente, txtTelefono, txtEquipo, txtFalla }) t.setText("");
            mostrar();
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    // Devuelve la orden de la fila elegida, o null si no hay ninguna
    private Orden elegida() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) {
            JOptionPane.showMessageDialog(this, "Elegí una orden de la tabla");
            return null;
        }
        return mostradas.get(fila);
    }

    private void cargarPresupuesto() {
        Orden o = elegida();
        if (o == null) return;
        try {
            o.cargarPresupuesto(txtDiagnostico.getText(), Double.parseDouble(txtPresupuesto.getText().trim()));
            txtDiagnostico.setText("");
            txtPresupuesto.setText("");
            mostrar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El presupuesto tiene que ser un número");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void responder(boolean acepta) {
        Orden o = elegida();
        if (o == null) return;
        try {
            o.responder(acepta);
            mostrar();
        } catch (IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void pagar() {
        Orden o = elegida();
        if (o == null) return;
        try {
            o.pagar();
            mostrar();
        } catch (IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void mostrar() {
        mostradas = taller.listar(txtBuscar.getText(), (String) cboFiltro.getSelectedItem());
        modelo.setRowCount(0);
        for (Orden o : mostradas) {
            modelo.addRow(new Object[] { o.getNumero(), o.getCliente(), o.getEquipo(), o.getDiagnostico(),
                    o.getPresupuesto(), o.getEstado(), o.getImporte(), o.isPagada() ? "Sí" : "No" });
        }
        double[] t = Taller.totales(mostradas);
        lblResumen.setText("   " + mostradas.size() + " órdenes   A cobrar: $" + t[0] + "   Cobrado: $" + t[1] + "   Pendiente: $" + t[2]);
    }
}`],
        main1('VentanaTaller')
      ]
    },
    res2: {
      intro: html`<p><code>Orden</code> es la de la resolución 1. Para cambiar una orden, el modelo la <strong>lee de la base</strong>, le aplica la operación (que valida el estado) y la vuelve a grabar con un <code>UPDATE</code>. Así las reglas siguen en un solo lugar. La búsqueda y el filtro los resuelve la base con <code>LIKE</code> y condiciones en el <code>WHERE</code>.</p>`,
      files: [
        ['service.sql', J`
CREATE DATABASE service;
USE service;

CREATE TABLE ordenes (
    numero INT AUTO_INCREMENT PRIMARY KEY,
    cliente VARCHAR(60) NOT NULL,
    telefono VARCHAR(30),
    equipo VARCHAR(60) NOT NULL,
    falla VARCHAR(120),
    diagnostico VARCHAR(120) NOT NULL DEFAULT '',
    presupuesto DECIMAL(12, 2) NOT NULL DEFAULT 0,
    estado VARCHAR(15) NOT NULL DEFAULT 'INGRESADO',
    pagada BOOLEAN NOT NULL DEFAULT FALSE
);`],
        conexion('service'),
        ['OrdenDAO.java', J`
import java.sql.*;
import java.util.ArrayList;

public class OrdenDAO {

    // Devuelve el número que le asignó la base (AUTO_INCREMENT)
    public int insertar(Orden o) throws SQLException {
        String sql = "INSERT INTO ordenes (cliente, telefono, equipo, falla) VALUES (?, ?, ?, ?)";
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, o.getCliente());
            ps.setString(2, o.getTelefono());
            ps.setString(3, o.getEquipo());
            ps.setString(4, o.getFalla());
            ps.executeUpdate();
            try (ResultSet rs = ps.getGeneratedKeys()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public Orden buscar(int numero) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("SELECT * FROM ordenes WHERE numero = ?")) {
            ps.setInt(1, numero);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) throw new IllegalArgumentException("No existe la orden " + numero);
                return crear(rs);
            }
        }
    }

    public void actualizar(Orden o) throws SQLException {
        String sql = "UPDATE ordenes SET diagnostico = ?, presupuesto = ?, estado = ?, pagada = ? WHERE numero = ?";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, o.getDiagnostico());
            ps.setDouble(2, o.getPresupuesto());
            ps.setString(3, o.getEstado());
            ps.setBoolean(4, o.isPagada());
            ps.setInt(5, o.getNumero());
            ps.executeUpdate();
        }
    }

    // filtro: 0 = todas, 1 = pendientes de pago, 2 = pagadas
    public ArrayList<Orden> listar(String texto, int filtro) throws SQLException {
        String sql = "SELECT * FROM ordenes WHERE (cliente LIKE ? OR equipo LIKE ?)";
        if (filtro == 1) sql += " AND pagada = FALSE AND estado IN ('ACEPTADO', 'RECHAZADO')";
        if (filtro == 2) sql += " AND pagada = TRUE";
        sql += " ORDER BY numero";
        ArrayList<Orden> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, "%" + texto.trim() + "%");
            ps.setString(2, "%" + texto.trim() + "%");
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) lista.add(crear(rs));
            }
        }
        return lista;
    }

    private Orden crear(ResultSet rs) throws SQLException {
        return new Orden(rs.getInt("numero"), rs.getString("cliente"), rs.getString("telefono"), rs.getString("equipo"),
                rs.getString("falla"), rs.getString("diagnostico"), rs.getDouble("presupuesto"),
                rs.getString("estado"), rs.getBoolean("pagada"));
    }
}`],
        ['Taller.java', J`
import java.sql.SQLException;
import java.util.ArrayList;

public class Taller {
    public static final String[] FILTROS = { "Todas", "Pendientes de pago", "Pagadas" };

    private OrdenDAO dao = new OrdenDAO();

    public int registrar(String cliente, String telefono, String equipo, String falla) throws SQLException {
        return dao.insertar(new Orden(0, cliente, telefono, equipo, falla));    // valida antes de grabar
    }

    // Leer, aplicar la regla (la valida Orden) y grabar
    public void cargarPresupuesto(int numero, String diagnostico, double monto) throws SQLException {
        Orden o = dao.buscar(numero);
        o.cargarPresupuesto(diagnostico, monto);
        dao.actualizar(o);
    }

    public void responder(int numero, boolean acepta) throws SQLException {
        Orden o = dao.buscar(numero);
        o.responder(acepta);
        dao.actualizar(o);
    }

    public void pagar(int numero) throws SQLException {
        Orden o = dao.buscar(numero);
        o.pagar();
        dao.actualizar(o);
    }

    public ArrayList<Orden> listar(String texto, int filtro) throws SQLException { return dao.listar(texto, filtro); }

    public static double[] totales(ArrayList<Orden> lista) {
        double total = 0, cobrado = 0;
        for (Orden o : lista) {
            total += o.getImporte();
            if (o.isPagada()) cobrado += o.getImporte();
        }
        return new double[] { total, cobrado, total - cobrado };
    }
}`],
        ['VTaller.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VTaller extends JFrame {
    private JTextField txtCliente = new JTextField(10), txtTelefono = new JTextField(8);
    private JTextField txtEquipo = new JTextField(10), txtFalla = new JTextField(14);
    private JButton btnRegistrar = new JButton("Registrar equipo");
    private JTextField txtDiagnostico = new JTextField(14), txtPresupuesto = new JTextField(7);
    private JButton btnPresupuesto = new JButton("Cargar presupuesto");
    private JButton btnAcepta = new JButton("Aceptó"), btnRechaza = new JButton("Rechazó");
    private JButton btnPagar = new JButton("Registrar pago");
    private JTextField txtBuscar = new JTextField(10);
    private JComboBox<String> cboFiltro = new JComboBox<>(Taller.FILTROS);
    private JButton btnListar = new JButton("Listar");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "N.º", "Cliente", "Equipo", "Diagnóstico", "Presupuesto", "Estado", "A cobrar", "Pagada" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblResumen = new JLabel(" ");
    private ArrayList<Orden> mostradas = new ArrayList<>();

    public VTaller() {
        super("Servicio técnico (MVC)");
        JPanel alta = new JPanel(new FlowLayout(FlowLayout.LEFT));
        alta.add(new JLabel("Cliente")); alta.add(txtCliente);
        alta.add(new JLabel("Teléfono")); alta.add(txtTelefono);
        alta.add(new JLabel("Equipo")); alta.add(txtEquipo);
        alta.add(new JLabel("Falla")); alta.add(txtFalla);
        alta.add(btnRegistrar);
        JPanel acciones = new JPanel(new FlowLayout(FlowLayout.LEFT));
        acciones.add(new JLabel("Orden elegida →  Diagnóstico")); acciones.add(txtDiagnostico);
        acciones.add(new JLabel("$")); acciones.add(txtPresupuesto);
        acciones.add(btnPresupuesto); acciones.add(btnAcepta); acciones.add(btnRechaza); acciones.add(btnPagar);
        JPanel arriba = new JPanel(new GridLayout(2, 1));
        arriba.add(alta);
        arriba.add(acciones);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Buscar")); abajo.add(txtBuscar);
        abajo.add(cboFiltro); abajo.add(btnListar); abajo.add(lblResumen);
        add(arriba, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnRegistrar.setActionCommand("REGISTRAR");
        btnPresupuesto.setActionCommand("PRESUPUESTO");
        btnAcepta.setActionCommand("ACEPTA");
        btnRechaza.setActionCommand("RECHAZA");
        btnPagar.setActionCommand("PAGAR");
        btnListar.setActionCommand("LISTAR");
        setSize(1000, 460);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getCliente() { return txtCliente.getText(); }
    public String getTelefono() { return txtTelefono.getText(); }
    public String getEquipo() { return txtEquipo.getText(); }
    public String getFalla() { return txtFalla.getText(); }
    public String getDiagnostico() { return txtDiagnostico.getText(); }
    public String getPresupuesto() { return txtPresupuesto.getText().trim(); }
    public String getBusqueda() { return txtBuscar.getText(); }
    public int getFiltro() { return cboFiltro.getSelectedIndex(); }

    // Número de la orden elegida, o -1 si no hay fila elegida
    public int getOrdenElegida() {
        int fila = tabla.getSelectedRow();
        return fila == -1 ? -1 : mostradas.get(fila).getNumero();
    }

    public void setControlador(ActionListener c) {
        for (JButton b : new JButton[] { btnRegistrar, btnPresupuesto, btnAcepta, btnRechaza, btnPagar, btnListar }) {
            b.addActionListener(c);
        }
    }

    public void mostrar(ArrayList<Orden> lista, double[] totales) {
        mostradas = lista;
        modelo.setRowCount(0);
        for (Orden o : lista) {
            modelo.addRow(new Object[] { o.getNumero(), o.getCliente(), o.getEquipo(), o.getDiagnostico(),
                    o.getPresupuesto(), o.getEstado(), o.getImporte(), o.isPagada() ? "Sí" : "No" });
        }
        lblResumen.setText("   " + lista.size() + " órdenes   A cobrar: $" + totales[0] + "   Cobrado: $" + totales[1] + "   Pendiente: $" + totales[2]);
    }

    public void limpiarAlta() {
        for (JTextField t : new JTextField[] { txtCliente, txtTelefono, txtEquipo, txtFalla }) t.setText("");
    }

    public void limpiarPresupuesto() {
        txtDiagnostico.setText("");
        txtPresupuesto.setText("");
    }

    public void aviso(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorTaller.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.util.ArrayList;

public class ControladorTaller implements ActionListener {
    private Taller modelo;
    private VTaller vista;

    public ControladorTaller(Taller modelo, VTaller vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        refrescar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        String accion = e.getActionCommand();
        try {
            if (accion.equals("REGISTRAR")) {
                int n = modelo.registrar(vista.getCliente(), vista.getTelefono(), vista.getEquipo(), vista.getFalla());
                vista.aviso("Se registró la orden N.º " + n);
                vista.limpiarAlta();
            } else if (!accion.equals("LISTAR")) {         // las demás acciones son sobre la orden elegida
                int numero = vista.getOrdenElegida();
                if (numero == -1) { vista.error("Elegí una orden de la tabla"); return; }
                switch (accion) {
                    case "PRESUPUESTO":
                        modelo.cargarPresupuesto(numero, vista.getDiagnostico(), Double.parseDouble(vista.getPresupuesto()));
                        vista.limpiarPresupuesto();
                        break;
                    case "ACEPTA": modelo.responder(numero, true); break;
                    case "RECHAZA": modelo.responder(numero, false); break;
                    case "PAGAR": modelo.pagar(numero); break;
                }
            }
            refrescar();
        } catch (NumberFormatException ex) {
            vista.error("El presupuesto tiene que ser un número");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void refrescar() {
        try {
            ArrayList<Orden> lista = modelo.listar(vista.getBusqueda(), vista.getFiltro());
            vista.mostrar(lista, Taller.totales(lista));
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VTaller', 'ControladorTaller', 'Taller')
      ]
    },
    tips: html`<ul>
<li>Cuando un enunciado habla de «aceptar», «rechazar», «pagar»… pensá en <strong>estados</strong>: un atributo <code>estado</code> con constantes y métodos que solo dejan pasar de un estado al siguiente.</li>
<li>El importe a cobrar <strong>no se guarda</strong>: se calcula a partir del estado. Si se guardara, podría quedar desactualizado.</li>
<li>El reporte también se puede pedir a la base: <code>SELECT SUM(CASE estado WHEN 'ACEPTADO' THEN presupuesto WHEN 'RECHAZADO' THEN 10000 ELSE 0 END) FROM ordenes WHERE pagada = TRUE</code>. Pero así la regla del cobro queda repetida en SQL y en Java.</li>
<li>Para la búsqueda con <code>LIKE</code>, los <code>%</code> van en el valor del parámetro, no en el texto SQL: <code>ps.setString(1, "%" + texto + "%")</code>.</li></ul>`
  });

  // ===================================================================== Quincho
  PDP.ejercicios.push({
    id: 'quincho', tipo: 'parcial', n: 6,
    title: 'Alquiler del quincho',
    sub: 'Reserva por día completo, fecha disponible, un alquiler por mes por departamento y deuda por reservas impagas.',
    conceptos: ['LocalDate', 'Validación entre objetos', 'Constantes', 'ArrayList', 'JTable', 'MVC', 'UNIQUE', 'MONTH()/YEAR()'],
    enunciado: html`
<p><i>Primera tanda, 2026.</i> Sistema para registrar el alquiler del quincho en la terraza de un edificio. El sistema debe usar JFrame y JTable.</p>
<ol>
  <li>Permitir registrar la reserva y el pago del quincho. Se alquila un día completo y sale $100.000.</li>
  <li>El sistema debe validar que la fecha está disponible para permitir reservar.</li>
  <li>El sistema no permite que un mismo departamento alquile 2 veces dentro del mismo mes.</li>
  <li>El sistema debe indicar la deuda de un departamento por el uso del quincho, sumando las reservas impagas.</li>
</ol>`,
    analisis: html`
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Reserva y pago</td><td>Clase <code>Reserva</code>: departamento, fecha (<code>LocalDate</code>) y si está pagada. Se puede pagar al reservar (casilla) o después (botón sobre la fila elegida).</td></tr>
    <tr><td>$100.000 por día</td><td>Constante <code>Reserva.PRECIO</code>.</td></tr>
    <tr><td>Fecha disponible</td><td>No puede haber otra reserva con la misma fecha. En la base: <code>fecha</code> con <code>UNIQUE</code>.</td></tr>
    <tr><td>Una vez por mes</td><td><code>reserva.mismoMes(otra)</code>: mismo departamento, mismo mes y mismo año. En SQL: <code>MONTH(fecha)</code> y <code>YEAR(fecha)</code>.</td></tr>
    <tr><td>Deuda</td><td>Cantidad de reservas impagas del departamento × $100.000.</td></tr>
  </tbody>
</table>
<div class="note warn"><strong>El año importa.</strong> «Mismo mes» es mismo mes <em>del mismo año</em>: marzo de 2026 y marzo de 2027 son meses distintos. Comparar solo <code>getMonth()</code> es un error típico.</div>
<div class="note">Las fechas se escriben como <code>aaaa-mm-dd</code> (por ejemplo <code>2026-05-16</code>), que es el formato que entiende <code>LocalDate.parse</code>. Si el texto no es una fecha válida, lanza <code>DateTimeParseException</code>.</div>`,
    uml: {
      label: 'Diagrama de clases del quincho',
      classes: [
        { id: 'R', name: 'Reserva', x: 10, y: 10, attrs: ['+ PRECIO: double = 100000 {static}', '- id: int', '- departamento: String', '- fecha: LocalDate', '- pagada: boolean'], methods: ['+ mismoMes(otra: Reserva): boolean', '+ pagar(): void', '+ getters'] },
        { id: 'Q', name: 'Quincho', x: 400, y: 10, attrs: ['- reservas: ArrayList<Reserva>'], methods: ['+ reservar(r: Reserva): void', '+ pagar(r: Reserva): void', '+ deuda(departamento: String): double', '+ listar(): ArrayList<Reserva>'] }
      ],
      rels: [{ from: 'R', to: 'Q', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VQuincho', ctrl: 'ControladorQuincho', modelo: 'Quincho', dao: 'ReservaDAO', entidad: 'Reserva' },
    demo: 'quincho',
    res1: {
      intro: html`<p><code>Quincho.reservar</code> recorre las reservas una sola vez y controla las dos reglas. El departamento se guarda en mayúsculas para que «3b» y «3B» sean el mismo.</p>`,
      files: [
        ['Reserva.java', J`
import java.time.LocalDate;

public class Reserva {
    public static final double PRECIO = 100000;       // día completo

    private int id;                // lo usa la resolución con base de datos
    private String departamento;
    private LocalDate fecha;
    private boolean pagada;

    public Reserva(int id, String departamento, LocalDate fecha, boolean pagada) {
        if (departamento == null || departamento.trim().isEmpty()) throw new IllegalArgumentException("Falta el departamento");
        if (fecha == null) throw new IllegalArgumentException("Falta la fecha");
        this.id = id;
        this.departamento = departamento.trim().toUpperCase();
        this.fecha = fecha;
        this.pagada = pagada;
    }

    // Mismo departamento en el mismo mes del mismo año
    public boolean mismoMes(Reserva otra) {
        return departamento.equals(otra.departamento)
                && fecha.getYear() == otra.fecha.getYear()
                && fecha.getMonthValue() == otra.fecha.getMonthValue();
    }

    public void pagar() {
        if (pagada) throw new IllegalStateException("La reserva del " + fecha + " ya está pagada");
        pagada = true;
    }

    public int getId() { return id; }
    public String getDepartamento() { return departamento; }
    public LocalDate getFecha() { return fecha; }
    public boolean isPagada() { return pagada; }
}`],
        ['Quincho.java', J`
import java.util.ArrayList;

public class Quincho {
    private ArrayList<Reserva> reservas = new ArrayList<>();

    public void reservar(Reserva r) {
        for (Reserva x : reservas) {
            if (x.getFecha().equals(r.getFecha())) {
                throw new IllegalArgumentException("El quincho ya está reservado el " + r.getFecha());
            }
            if (x.mismoMes(r)) {
                throw new IllegalArgumentException("El departamento " + r.getDepartamento() + " ya alquiló el quincho en "
                        + r.getFecha().getMonthValue() + "/" + r.getFecha().getYear());
            }
        }
        reservas.add(r);
    }

    public void pagar(Reserva r) { r.pagar(); }

    // Suma de las reservas impagas del departamento
    public double deuda(String departamento) {
        double total = 0;
        for (Reserva r : reservas) {
            if (r.getDepartamento().equals(departamento.trim().toUpperCase()) && !r.isPagada()) total += Reserva.PRECIO;
        }
        return total;
    }

    public ArrayList<Reserva> listar() {
        ArrayList<Reserva> copia = new ArrayList<>(reservas);
        copia.sort((a, b) -> a.getFecha().compareTo(b.getFecha()));
        return copia;
    }
}`],
        ['VentanaQuincho.java', J`
import java.awt.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaQuincho extends JFrame {
    private Quincho quincho = new Quincho();
    private ArrayList<Reserva> mostradas = new ArrayList<>();

    private JTextField txtDepto = new JTextField(5);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JCheckBox chkPaga = new JCheckBox("Paga ahora");
    private JButton btnReservar = new JButton("Reservar");
    private JButton btnPagar = new JButton("Registrar pago de la elegida");
    private JTextField txtDeptoDeuda = new JTextField(5);
    private JButton btnDeuda = new JButton("Ver deuda");
    private JLabel lblDeuda = new JLabel(" ");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Fecha", "Departamento", "Importe", "Estado" }, 0);
    private JTable tabla = new JTable(modelo);

    public VentanaQuincho() {
        super("Quincho de la terraza");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Departamento")); form.add(txtDepto);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(chkPaga); form.add(btnReservar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnPagar);
        abajo.add(new JLabel("   Deuda del departamento")); abajo.add(txtDeptoDeuda);
        abajo.add(btnDeuda); abajo.add(lblDeuda);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnReservar.addActionListener(e -> reservar());
        btnPagar.addActionListener(e -> pagar());
        btnDeuda.addActionListener(e -> verDeuda());
        setSize(820, 400);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void reservar() {
        try {
            quincho.reservar(new Reserva(0, txtDepto.getText(), LocalDate.parse(txtFecha.getText().trim()), chkPaga.isSelected()));
            txtDepto.setText("");
            chkPaga.setSelected(false);
            mostrar();
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd, por ejemplo 2026-05-16");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void pagar() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) {
            JOptionPane.showMessageDialog(this, "Elegí una reserva de la tabla");
            return;
        }
        try {
            quincho.pagar(mostradas.get(fila));
            mostrar();
        } catch (IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void verDeuda() {
        String depto = txtDeptoDeuda.getText().trim().toUpperCase();
        if (depto.isEmpty()) {
            JOptionPane.showMessageDialog(this, "Escribí el departamento");
            return;
        }
        lblDeuda.setText("El " + depto + " debe $" + quincho.deuda(depto));
    }

    private void mostrar() {
        mostradas = quincho.listar();
        modelo.setRowCount(0);
        for (Reserva r : mostradas) {
            modelo.addRow(new Object[] { r.getFecha(), r.getDepartamento(), Reserva.PRECIO, r.isPagada() ? "Pagada" : "Impaga" });
        }
    }
}`],
        main1('VentanaQuincho')
      ]
    },
    res2: {
      intro: html`<p><code>Reserva</code> es la de la resolución 1. La fecha tiene <code>UNIQUE</code>: la base no deja reservar dos veces el mismo día. La regla del mes se consulta antes de insertar con <code>MONTH()</code> y <code>YEAR()</code>, y la deuda con un <code>COUNT(*)</code> de las impagas.</p>`,
      files: [
        ['quincho.sql', J`
CREATE DATABASE quincho;
USE quincho;

CREATE TABLE reservas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    departamento VARCHAR(10) NOT NULL,
    fecha DATE NOT NULL UNIQUE,              -- un solo alquiler por día
    pagada BOOLEAN NOT NULL DEFAULT FALSE
);`],
        conexion('quincho'),
        ['ReservaDAO.java', J`
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;

public class ReservaDAO {

    public void insertar(Reserva r) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("INSERT INTO reservas (departamento, fecha, pagada) VALUES (?, ?, ?)")) {
            ps.setString(1, r.getDepartamento());
            ps.setDate(2, Date.valueOf(r.getFecha()));          // LocalDate → java.sql.Date
            ps.setBoolean(3, r.isPagada());
            ps.executeUpdate();
        }
    }

    // Cuántas reservas tiene el departamento en ese mes y año
    public int contarEnMes(String departamento, LocalDate fecha) throws SQLException {
        String sql = "SELECT COUNT(*) FROM reservas WHERE departamento = ? AND YEAR(fecha) = ? AND MONTH(fecha) = ?";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, departamento);
            ps.setInt(2, fecha.getYear());
            ps.setInt(3, fecha.getMonthValue());
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public int contarImpagas(String departamento) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("SELECT COUNT(*) FROM reservas WHERE departamento = ? AND pagada = FALSE")) {
            ps.setString(1, departamento);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1);
            }
        }
    }

    public void marcarPagada(int id) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE reservas SET pagada = TRUE WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    public ArrayList<Reserva> listar() throws SQLException {
        ArrayList<Reserva> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener();
             Statement st = con.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM reservas ORDER BY fecha")) {
            while (rs.next()) {
                lista.add(new Reserva(rs.getInt("id"), rs.getString("departamento"),
                        rs.getDate("fecha").toLocalDate(), rs.getBoolean("pagada")));
            }
        }
        return lista;
    }
}`],
        ['Quincho.java', J`
import java.sql.SQLException;
import java.sql.SQLIntegrityConstraintViolationException;
import java.util.ArrayList;

public class Quincho {
    private ReservaDAO dao = new ReservaDAO();

    public void reservar(Reserva r) throws SQLException {
        if (dao.contarEnMes(r.getDepartamento(), r.getFecha()) > 0) {
            throw new IllegalArgumentException("El departamento " + r.getDepartamento() + " ya alquiló el quincho en "
                    + r.getFecha().getMonthValue() + "/" + r.getFecha().getYear());
        }
        try {
            dao.insertar(r);
        } catch (SQLIntegrityConstraintViolationException ex) {          // violó el UNIQUE de la fecha
            throw new IllegalArgumentException("El quincho ya está reservado el " + r.getFecha());
        }
    }

    public void pagar(Reserva r) throws SQLException {
        r.pagar();                      // valida que no estuviera pagada
        dao.marcarPagada(r.getId());
    }

    public double deuda(String departamento) throws SQLException {
        return dao.contarImpagas(departamento.trim().toUpperCase()) * Reserva.PRECIO;
    }

    public ArrayList<Reserva> listar() throws SQLException { return dao.listar(); }
}`],
        ['VQuincho.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.time.LocalDate;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VQuincho extends JFrame {
    private JTextField txtDepto = new JTextField(5);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JCheckBox chkPaga = new JCheckBox("Paga ahora");
    private JButton btnReservar = new JButton("Reservar");
    private JButton btnPagar = new JButton("Registrar pago de la elegida");
    private JTextField txtDeptoDeuda = new JTextField(5);
    private JButton btnDeuda = new JButton("Ver deuda");
    private JLabel lblDeuda = new JLabel(" ");
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Fecha", "Departamento", "Importe", "Estado" }, 0);
    private JTable tabla = new JTable(modelo);
    private ArrayList<Reserva> mostradas = new ArrayList<>();

    public VQuincho() {
        super("Quincho de la terraza (MVC)");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Departamento")); form.add(txtDepto);
        form.add(new JLabel("Fecha (aaaa-mm-dd)")); form.add(txtFecha);
        form.add(chkPaga); form.add(btnReservar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(btnPagar);
        abajo.add(new JLabel("   Deuda del departamento")); abajo.add(txtDeptoDeuda);
        abajo.add(btnDeuda); abajo.add(lblDeuda);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnReservar.setActionCommand("RESERVAR");
        btnPagar.setActionCommand("PAGAR");
        btnDeuda.setActionCommand("DEUDA");
        setSize(820, 400);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getDepartamento() { return txtDepto.getText(); }
    public String getFecha() { return txtFecha.getText().trim(); }
    public boolean getPagaAhora() { return chkPaga.isSelected(); }
    public String getDeptoDeuda() { return txtDeptoDeuda.getText().trim(); }
    public Reserva getReservaElegida() {
        int fila = tabla.getSelectedRow();
        return fila == -1 ? null : mostradas.get(fila);
    }

    public void setControlador(ActionListener c) {
        btnReservar.addActionListener(c);
        btnPagar.addActionListener(c);
        btnDeuda.addActionListener(c);
    }

    public void mostrar(ArrayList<Reserva> lista) {
        mostradas = lista;
        modelo.setRowCount(0);
        for (Reserva r : lista) {
            modelo.addRow(new Object[] { r.getFecha(), r.getDepartamento(), Reserva.PRECIO, r.isPagada() ? "Pagada" : "Impaga" });
        }
    }

    public void mostrarDeuda(String depto, double deuda) { lblDeuda.setText("El " + depto.toUpperCase() + " debe $" + deuda); }

    public void limpiar() {
        txtDepto.setText("");
        chkPaga.setSelected(false);
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorQuincho.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class ControladorQuincho implements ActionListener {
    private Quincho modelo;
    private VQuincho vista;

    public ControladorQuincho(Quincho modelo, VQuincho vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        refrescar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "RESERVAR":
                    modelo.reservar(new Reserva(0, vista.getDepartamento(), LocalDate.parse(vista.getFecha()), vista.getPagaAhora()));
                    vista.limpiar();
                    break;
                case "PAGAR":
                    Reserva r = vista.getReservaElegida();
                    if (r == null) { vista.error("Elegí una reserva de la tabla"); return; }
                    modelo.pagar(r);
                    break;
                case "DEUDA":
                    if (vista.getDeptoDeuda().isEmpty()) { vista.error("Escribí el departamento"); return; }
                    vista.mostrarDeuda(vista.getDeptoDeuda(), modelo.deuda(vista.getDeptoDeuda()));
                    break;
            }
            refrescar();
        } catch (DateTimeParseException ex) {
            vista.error("La fecha va como aaaa-mm-dd, por ejemplo 2026-05-16");
        } catch (IllegalArgumentException | IllegalStateException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void refrescar() {
        try {
            vista.mostrar(modelo.listar());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VQuincho', 'ControladorQuincho', 'Quincho')
      ]
    },
    tips: html`<ul>
<li>Para fechas usá <code>LocalDate</code> (paquete <code>java.time</code>): se comparan con <code>equals</code> y <code>compareTo</code>, y tienen <code>getYear()</code>, <code>getMonthValue()</code>, <code>isBefore()</code>…</li>
<li>Con JDBC: <code>Date.valueOf(localDate)</code> para grabar y <code>rs.getDate("fecha").toLocalDate()</code> para leer.</li>
<li>La deuda <strong>no se guarda</strong>: se calcula sumando las reservas impagas. Así nunca queda desactualizada.</li>
<li>Una mejora fácil de agregar: no permitir reservar fechas pasadas con <code>fecha.isBefore(LocalDate.now())</code>.</li></ul>`
  });
})();
