/* Ejercicios de parcial (4.ª parte): inmuebles con búsqueda combinada, turnero con dos ventanas y venta de empanadas.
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

  // ===================================================================== Inmuebles
  PDP.ejercicios.push({
    id: 'inmuebles', tipo: 'parcial', n: 10,
    title: 'Inmuebles: búsqueda por varios criterios',
    sub: 'Registro de inmuebles en venta o alquiler y búsqueda combinando tipo, operación, zona, dormitorios y precio máximo.',
    conceptos: ['Objeto búsqueda', 'Criterios opcionales', 'Constantes', 'ArrayList', 'JTable', 'JComboBox', 'MVC', 'WHERE dinámico'],
    enunciado: html`
<p>Sistema para registrar inmuebles y que permita realizar búsquedas por varios criterios en simultáneo.</p>
<ul>
  <li>Ejemplo: quiero ver todos los departamentos de 2 dormitorios en alquiler, con precio de hasta $800.000.</li>
  <li>Ejemplo 2: quiero ver todas las casas en venta, de hasta 150 millones, en Yerba Buena.</li>
</ul>
<p>Como inspiración, prueben buscar propiedades en venta o alquiler en Mercado Libre, para ver qué criterios de búsqueda se usan normalmente.</p>`,
    analisis: html`
<p>Es pariente del parcial de <a href="#/ejercicio/propiedades">propiedades en alquiler</a>, pero con más criterios y con la <strong>operación</strong> (venta o alquiler) como dato. Los dos ejemplos marcan qué criterios hacen falta como mínimo:</p>
<table>
  <thead><tr><th>Criterio</th><th>Ejemplo 1</th><th>Ejemplo 2</th><th>Cómo se compara</th></tr></thead>
  <tbody>
    <tr><td>Tipo</td><td>departamento</td><td>casa</td><td>igual</td></tr>
    <tr><td>Operación</td><td>alquiler</td><td>venta</td><td>igual</td></tr>
    <tr><td>Dormitorios</td><td>2</td><td>—</td><td>igual</td></tr>
    <tr><td>Precio máximo</td><td>800.000</td><td>150.000.000</td><td><code>precio &lt;= máximo</code></td></tr>
    <tr><td>Zona</td><td>—</td><td>Yerba Buena</td><td>igual</td></tr>
  </tbody>
</table>
<p>Cada criterio es <strong>opcional</strong>: el que se deja en «Cualquiera» o vacío no filtra. Se agrupan en una clase <code>Busqueda</code> que sabe si un inmueble la cumple; con base de datos, cada criterio usado agrega un <code>AND</code> al <code>WHERE</code>.</p>
<div class="note">Tipos, operaciones y zonas son listas fijas (constantes) que se eligen con <code>JComboBox</code>: así «Yerba Buena» y «yerba buena» no quedan como zonas distintas.</div>`,
    uml: {
      label: 'Diagrama de clases de los inmuebles',
      classes: [
        { id: 'I', name: 'Inmueble', x: 10, y: 10, attrs: ['+ TIPOS, OPERACIONES, ZONAS: String[] {static}', '- id: int', '- tipo: String', '- operacion: String', '- zona: String', '- direccion: String', '- dormitorios: int', '- precio: double'], methods: ['+ Inmueble(id, tipo, operacion, zona, dir, dorm, precio)', '+ getters'] },
        { id: 'B', name: 'Busqueda', x: 10, y: 290, attrs: ['- tipo, operacion, zona: String', '- dormitorios: int', '- precioMax: double'], methods: ['+ cumple(i: Inmueble): boolean', '+ cantidadCriterios(): int'] },
        { id: 'M', name: 'Inmobiliaria', x: 520, y: 10, attrs: ['- inmuebles: ArrayList<Inmueble>'], methods: ['+ registrar(i: Inmueble): void', '+ listar(): ArrayList<Inmueble>', '+ buscar(b: Busqueda): ArrayList<Inmueble>'] }
      ],
      rels: [
        { from: 'I', to: 'M', type: 'agregacion', m1: '0..*', m2: '1' },
        { from: 'M', to: 'B', type: 'dependencia', label: 'usa' },
        { from: 'B', to: 'I', type: 'dependencia', label: 'evalúa' }
      ]
    },
    mvc: { vista: 'VInmobiliaria', ctrl: 'ControladorInmobiliaria', modelo: 'Inmobiliaria', dao: 'InmuebleDAO', entidad: 'Inmueble' },
    demo: 'inmuebles',
    res1: {
      intro: html`<p>En <code>Busqueda</code>, <code>null</code> significa «cualquiera» para los textos, <code>-1</code> para los dormitorios (0 es un valor real: un local o un monoambiente) y <code>0</code> para el precio máximo.</p>`,
      files: [
        ['Inmueble.java', J`
public class Inmueble {
    public static final String[] TIPOS = { "Casa", "Departamento", "PH", "Terreno", "Local" };
    public static final String[] OPERACIONES = { "Venta", "Alquiler" };
    public static final String[] ZONAS = { "San Miguel de Tucumán", "Yerba Buena", "Tafí Viejo", "Banda del Río Salí" };

    private int id;                // lo usa la resolución con base de datos
    private String tipo;
    private String operacion;
    private String zona;
    private String direccion;
    private int dormitorios;
    private double precio;

    public Inmueble(int id, String tipo, String operacion, String zona, String direccion, int dormitorios, double precio) {
        if (direccion == null || direccion.trim().isEmpty()) throw new IllegalArgumentException("Falta la dirección");
        if (dormitorios < 0) throw new IllegalArgumentException("Los dormitorios no pueden ser negativos");
        if (precio <= 0) throw new IllegalArgumentException("El precio tiene que ser positivo");
        this.id = id;
        this.tipo = tipo;
        this.operacion = operacion;
        this.zona = zona;
        this.direccion = direccion.trim();
        this.dormitorios = dormitorios;
        this.precio = precio;
    }

    public int getId() { return id; }
    public String getTipo() { return tipo; }
    public String getOperacion() { return operacion; }
    public String getZona() { return zona; }
    public String getDireccion() { return direccion; }
    public int getDormitorios() { return dormitorios; }
    public double getPrecio() { return precio; }
}`],
        ['Busqueda.java', J`
public class Busqueda {
    private String tipo;           // null: cualquiera
    private String operacion;      // null: cualquiera
    private String zona;           // null: cualquiera
    private int dormitorios;       // -1: cualquiera
    private double precioMax;      // 0: sin tope

    public Busqueda(String tipo, String operacion, String zona, int dormitorios, double precioMax) {
        if (precioMax < 0) throw new IllegalArgumentException("El precio máximo no puede ser negativo");
        this.tipo = tipo;
        this.operacion = operacion;
        this.zona = zona;
        this.dormitorios = dormitorios;
        this.precioMax = precioMax;
    }

    // Un criterio que no se usó no descarta nada
    public boolean cumple(Inmueble i) {
        if (tipo != null && !i.getTipo().equals(tipo)) return false;
        if (operacion != null && !i.getOperacion().equals(operacion)) return false;
        if (zona != null && !i.getZona().equals(zona)) return false;
        if (dormitorios != -1 && i.getDormitorios() != dormitorios) return false;
        if (precioMax > 0 && i.getPrecio() > precioMax) return false;
        return true;
    }

    public int cantidadCriterios() {
        int n = 0;
        if (tipo != null) n++;
        if (operacion != null) n++;
        if (zona != null) n++;
        if (dormitorios != -1) n++;
        if (precioMax > 0) n++;
        return n;
    }

    public String getTipo() { return tipo; }
    public String getOperacion() { return operacion; }
    public String getZona() { return zona; }
    public int getDormitorios() { return dormitorios; }
    public double getPrecioMax() { return precioMax; }
}`],
        ['Inmobiliaria.java', J`
import java.util.ArrayList;

public class Inmobiliaria {
    private ArrayList<Inmueble> inmuebles = new ArrayList<>();

    public void registrar(Inmueble i) { inmuebles.add(i); }

    public ArrayList<Inmueble> listar() { return new ArrayList<>(inmuebles); }

    public ArrayList<Inmueble> buscar(Busqueda b) {
        ArrayList<Inmueble> r = new ArrayList<>();
        for (Inmueble i : inmuebles) {
            if (b.cumple(i)) r.add(i);
        }
        r.sort((x, y) -> Double.compare(x.getPrecio(), y.getPrecio()));
        return r;
    }
}`],
        ['VentanaInmobiliaria.java', J`
import java.awt.*;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaInmobiliaria extends JFrame {
    private static final String CUALQUIERA = "Cualquiera";

    private Inmobiliaria inmobiliaria = new Inmobiliaria();

    // Alta
    private JComboBox<String> cboTipo = new JComboBox<>(Inmueble.TIPOS);
    private JComboBox<String> cboOperacion = new JComboBox<>(Inmueble.OPERACIONES);
    private JComboBox<String> cboZona = new JComboBox<>(Inmueble.ZONAS);
    private JTextField txtDireccion = new JTextField(12);
    private JTextField txtDormitorios = new JTextField(2);
    private JTextField txtPrecio = new JTextField(9);
    private JButton btnRegistrar = new JButton("Registrar");
    // Búsqueda: el primer elemento de cada combo es "Cualquiera"
    private JComboBox<String> cboBTipo = combo(Inmueble.TIPOS);
    private JComboBox<String> cboBOperacion = combo(Inmueble.OPERACIONES);
    private JComboBox<String> cboBZona = combo(Inmueble.ZONAS);
    private JComboBox<String> cboBDormitorios = combo(new String[] { "0", "1", "2", "3", "4", "5" });
    private JTextField txtBPrecio = new JTextField(9);
    private JButton btnBuscar = new JButton("Buscar");
    private JButton btnTodos = new JButton("Ver todos");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Tipo", "Operación", "Zona", "Dirección", "Dormitorios", "Precio" }, 0);
    private JLabel lblResultados = new JLabel(" ");

    public VentanaInmobiliaria() {
        super("Inmobiliaria");
        JPanel alta = new JPanel(new FlowLayout(FlowLayout.LEFT));
        alta.setBorder(BorderFactory.createTitledBorder("Nuevo inmueble"));
        alta.add(cboTipo); alta.add(cboOperacion); alta.add(cboZona);
        alta.add(new JLabel("Dirección")); alta.add(txtDireccion);
        alta.add(new JLabel("Dorm.")); alta.add(txtDormitorios);
        alta.add(new JLabel("Precio")); alta.add(txtPrecio);
        alta.add(btnRegistrar);
        JPanel busca = new JPanel(new FlowLayout(FlowLayout.LEFT));
        busca.setBorder(BorderFactory.createTitledBorder("Buscar (lo que quede en Cualquiera o vacío no filtra)"));
        busca.add(cboBTipo); busca.add(cboBOperacion); busca.add(cboBZona);
        busca.add(new JLabel("Dorm.")); busca.add(cboBDormitorios);
        busca.add(new JLabel("Hasta $")); busca.add(txtBPrecio);
        busca.add(btnBuscar); busca.add(btnTodos);
        JPanel arriba = new JPanel(new GridLayout(2, 1));
        arriba.add(alta);
        arriba.add(busca);
        add(arriba, BorderLayout.NORTH);
        add(new JScrollPane(new JTable(modelo)), BorderLayout.CENTER);
        add(lblResultados, BorderLayout.SOUTH);

        btnRegistrar.addActionListener(e -> registrar());
        btnBuscar.addActionListener(e -> buscar());
        btnTodos.addActionListener(e -> mostrar(inmobiliaria.listar(), "Todos los inmuebles"));
        setSize(1000, 460);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private static JComboBox<String> combo(String[] opciones) {
        JComboBox<String> c = new JComboBox<>();
        c.addItem(CUALQUIERA);
        for (String o : opciones) c.addItem(o);
        return c;
    }

    private static String elegido(JComboBox<String> c) {           // null si quedó en "Cualquiera"
        return c.getSelectedIndex() == 0 ? null : (String) c.getSelectedItem();
    }

    private void registrar() {
        try {
            inmobiliaria.registrar(new Inmueble(0, (String) cboTipo.getSelectedItem(), (String) cboOperacion.getSelectedItem(),
                    (String) cboZona.getSelectedItem(), txtDireccion.getText(),
                    Integer.parseInt(txtDormitorios.getText().trim()), Double.parseDouble(txtPrecio.getText().trim())));
            for (JTextField t : new JTextField[] { txtDireccion, txtDormitorios, txtPrecio }) t.setText("");
            mostrar(inmobiliaria.listar(), "Todos los inmuebles");
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Dormitorios y precio tienen que ser números");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void buscar() {
        try {
            String dorm = elegido(cboBDormitorios);
            String precio = txtBPrecio.getText().trim();
            Busqueda b = new Busqueda(elegido(cboBTipo), elegido(cboBOperacion), elegido(cboBZona),
                    dorm == null ? -1 : Integer.parseInt(dorm), precio.isEmpty() ? 0 : Double.parseDouble(precio));
            mostrar(inmobiliaria.buscar(b), b.cantidadCriterios() + " criterios");
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El precio máximo tiene que ser un número");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void mostrar(ArrayList<Inmueble> lista, String detalle) {
        modelo.setRowCount(0);
        for (Inmueble i : lista) {
            modelo.addRow(new Object[] { i.getTipo(), i.getOperacion(), i.getZona(), i.getDireccion(), i.getDormitorios(), i.getPrecio() });
        }
        lblResultados.setText(lista.size() + " resultados (" + detalle + ")");
    }
}`],
        main1('VentanaInmobiliaria')
      ]
    },
    res2: {
      intro: html`<p><code>Inmueble</code> y <code>Busqueda</code> son las de la resolución 1. El DAO arma la consulta con <code>WHERE 1 = 1</code> y un <code>AND</code> por cada criterio usado; los valores se juntan en una lista y se cargan con <code>setObject</code>, siempre como parámetros (nunca pegados al texto SQL).</p>`,
      files: [
        ['inmuebles.sql', J`
CREATE DATABASE inmuebles;
USE inmuebles;

CREATE TABLE inmuebles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo VARCHAR(20) NOT NULL,
    operacion VARCHAR(10) NOT NULL,         -- 'Venta' o 'Alquiler'
    zona VARCHAR(40) NOT NULL,
    direccion VARCHAR(80) NOT NULL,
    dormitorios INT NOT NULL,
    precio DECIMAL(14, 2) NOT NULL
);`],
        conexion('inmuebles'),
        ['InmuebleDAO.java', J`
import java.sql.*;
import java.util.ArrayList;

public class InmuebleDAO {

    public void insertar(Inmueble i) throws SQLException {
        String sql = "INSERT INTO inmuebles (tipo, operacion, zona, direccion, dormitorios, precio) VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, i.getTipo());
            ps.setString(2, i.getOperacion());
            ps.setString(3, i.getZona());
            ps.setString(4, i.getDireccion());
            ps.setInt(5, i.getDormitorios());
            ps.setDouble(6, i.getPrecio());
            ps.executeUpdate();
        }
    }

    public ArrayList<Inmueble> buscar(Busqueda b) throws SQLException {
        String sql = "SELECT * FROM inmuebles WHERE 1 = 1";
        ArrayList<Object> valores = new ArrayList<>();
        if (b.getTipo() != null) { sql += " AND tipo = ?"; valores.add(b.getTipo()); }
        if (b.getOperacion() != null) { sql += " AND operacion = ?"; valores.add(b.getOperacion()); }
        if (b.getZona() != null) { sql += " AND zona = ?"; valores.add(b.getZona()); }
        if (b.getDormitorios() != -1) { sql += " AND dormitorios = ?"; valores.add(b.getDormitorios()); }
        if (b.getPrecioMax() > 0) { sql += " AND precio <= ?"; valores.add(b.getPrecioMax()); }
        sql += " ORDER BY precio";

        ArrayList<Inmueble> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            for (int k = 0; k < valores.size(); k++) ps.setObject(k + 1, valores.get(k));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lista.add(new Inmueble(rs.getInt("id"), rs.getString("tipo"), rs.getString("operacion"), rs.getString("zona"),
                            rs.getString("direccion"), rs.getInt("dormitorios"), rs.getDouble("precio")));
                }
            }
        }
        return lista;
    }
}`],
        ['Inmobiliaria.java', J`
import java.sql.SQLException;
import java.util.ArrayList;

public class Inmobiliaria {
    private InmuebleDAO dao = new InmuebleDAO();

    public void registrar(Inmueble i) throws SQLException { dao.insertar(i); }

    // Listar todos es buscar sin criterios
    public ArrayList<Inmueble> listar() throws SQLException { return dao.buscar(new Busqueda(null, null, null, -1, 0)); }

    public ArrayList<Inmueble> buscar(Busqueda b) throws SQLException { return dao.buscar(b); }
}`],
        ['VInmobiliaria.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VInmobiliaria extends JFrame {
    private static final String CUALQUIERA = "Cualquiera";

    private JComboBox<String> cboTipo = new JComboBox<>(Inmueble.TIPOS);
    private JComboBox<String> cboOperacion = new JComboBox<>(Inmueble.OPERACIONES);
    private JComboBox<String> cboZona = new JComboBox<>(Inmueble.ZONAS);
    private JTextField txtDireccion = new JTextField(12);
    private JTextField txtDormitorios = new JTextField(2);
    private JTextField txtPrecio = new JTextField(9);
    private JButton btnRegistrar = new JButton("Registrar");
    private JComboBox<String> cboBTipo = combo(Inmueble.TIPOS);
    private JComboBox<String> cboBOperacion = combo(Inmueble.OPERACIONES);
    private JComboBox<String> cboBZona = combo(Inmueble.ZONAS);
    private JComboBox<String> cboBDormitorios = combo(new String[] { "0", "1", "2", "3", "4", "5" });
    private JTextField txtBPrecio = new JTextField(9);
    private JButton btnBuscar = new JButton("Buscar");
    private JButton btnTodos = new JButton("Ver todos");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "Tipo", "Operación", "Zona", "Dirección", "Dormitorios", "Precio" }, 0);
    private JLabel lblResultados = new JLabel(" ");

    public VInmobiliaria() {
        super("Inmobiliaria (MVC)");
        JPanel alta = new JPanel(new FlowLayout(FlowLayout.LEFT));
        alta.setBorder(BorderFactory.createTitledBorder("Nuevo inmueble"));
        alta.add(cboTipo); alta.add(cboOperacion); alta.add(cboZona);
        alta.add(new JLabel("Dirección")); alta.add(txtDireccion);
        alta.add(new JLabel("Dorm.")); alta.add(txtDormitorios);
        alta.add(new JLabel("Precio")); alta.add(txtPrecio);
        alta.add(btnRegistrar);
        JPanel busca = new JPanel(new FlowLayout(FlowLayout.LEFT));
        busca.setBorder(BorderFactory.createTitledBorder("Buscar (lo que quede en Cualquiera o vacío no filtra)"));
        busca.add(cboBTipo); busca.add(cboBOperacion); busca.add(cboBZona);
        busca.add(new JLabel("Dorm.")); busca.add(cboBDormitorios);
        busca.add(new JLabel("Hasta $")); busca.add(txtBPrecio);
        busca.add(btnBuscar); busca.add(btnTodos);
        JPanel arriba = new JPanel(new GridLayout(2, 1));
        arriba.add(alta);
        arriba.add(busca);
        add(arriba, BorderLayout.NORTH);
        add(new JScrollPane(new JTable(modelo)), BorderLayout.CENTER);
        add(lblResultados, BorderLayout.SOUTH);
        btnRegistrar.setActionCommand("REGISTRAR");
        btnBuscar.setActionCommand("BUSCAR");
        btnTodos.setActionCommand("TODOS");
        setSize(1000, 460);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private static JComboBox<String> combo(String[] opciones) {
        JComboBox<String> c = new JComboBox<>();
        c.addItem(CUALQUIERA);
        for (String o : opciones) c.addItem(o);
        return c;
    }

    private static String elegido(JComboBox<String> c) { return c.getSelectedIndex() == 0 ? null : (String) c.getSelectedItem(); }

    public String getTipo() { return (String) cboTipo.getSelectedItem(); }
    public String getOperacion() { return (String) cboOperacion.getSelectedItem(); }
    public String getZona() { return (String) cboZona.getSelectedItem(); }
    public String getDireccion() { return txtDireccion.getText(); }
    public String getDormitorios() { return txtDormitorios.getText().trim(); }
    public String getPrecio() { return txtPrecio.getText().trim(); }
    public String getBTipo() { return elegido(cboBTipo); }
    public String getBOperacion() { return elegido(cboBOperacion); }
    public String getBZona() { return elegido(cboBZona); }
    public String getBDormitorios() { return elegido(cboBDormitorios); }
    public String getBPrecio() { return txtBPrecio.getText().trim(); }

    public void setControlador(ActionListener c) {
        btnRegistrar.addActionListener(c);
        btnBuscar.addActionListener(c);
        btnTodos.addActionListener(c);
    }

    public void mostrar(ArrayList<Inmueble> lista, String detalle) {
        modelo.setRowCount(0);
        for (Inmueble i : lista) {
            modelo.addRow(new Object[] { i.getTipo(), i.getOperacion(), i.getZona(), i.getDireccion(), i.getDormitorios(), i.getPrecio() });
        }
        lblResultados.setText(lista.size() + " resultados (" + detalle + ")");
    }

    public void limpiar() {
        for (JTextField t : new JTextField[] { txtDireccion, txtDormitorios, txtPrecio }) t.setText("");
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorInmobiliaria.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;

public class ControladorInmobiliaria implements ActionListener {
    private Inmobiliaria modelo;
    private VInmobiliaria vista;

    public ControladorInmobiliaria(Inmobiliaria modelo, VInmobiliaria vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        verTodos();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "REGISTRAR":
                    modelo.registrar(new Inmueble(0, vista.getTipo(), vista.getOperacion(), vista.getZona(), vista.getDireccion(),
                            Integer.parseInt(vista.getDormitorios()), Double.parseDouble(vista.getPrecio())));
                    vista.limpiar();
                    verTodos();
                    break;
                case "BUSCAR":
                    String dorm = vista.getBDormitorios();
                    Busqueda b = new Busqueda(vista.getBTipo(), vista.getBOperacion(), vista.getBZona(),
                            dorm == null ? -1 : Integer.parseInt(dorm),
                            vista.getBPrecio().isEmpty() ? 0 : Double.parseDouble(vista.getBPrecio()));
                    vista.mostrar(modelo.buscar(b), b.cantidadCriterios() + " criterios");
                    break;
                case "TODOS":
                    verTodos();
                    break;
            }
        } catch (NumberFormatException ex) {
            vista.error("Dormitorios y precios tienen que ser números");
        } catch (IllegalArgumentException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void verTodos() {
        try {
            vista.mostrar(modelo.listar(), "todos los inmuebles");
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VInmobiliaria', 'ControladorInmobiliaria', 'Inmobiliaria')
      ]
    },
    tips: html`<ul>
<li>Antes de programar, armá la tabla de criterios a partir de los ejemplos del enunciado: muestra qué datos guardar y cómo comparar cada uno (igual, mínimo o máximo).</li>
<li>Nunca armes el SQL pegando lo que escribió el usuario (<code>"… zona = '" + zona + "'"</code>): es la puerta de la <strong>inyección SQL</strong>. Los valores siempre van con <code>?</code>.</li>
<li>Si te piden «hasta 150 millones», cargá el número completo (150000000) o agregá un combo con «millones»: lo importante es que la comparación sea con el mismo número que se guardó.</li></ul>`
  });

  // ===================================================================== Turnero
  PDP.ejercicios.push({
    id: 'turnero', tipo: 'parcial', n: 11,
    title: 'Turnero con pantalla de TV',
    sub: 'Carga de turnos con fecha y hora, una segunda ventana con el turno actual y la cola, y el botón SIGUIENTE.',
    conceptos: ['Dos ventanas', 'LocalDateTime', 'Cola (FIFO)', 'ArrayList', 'JTable', 'JLabel grande', 'MVC', 'Timer', 'DEFAULT CURRENT_TIMESTAMP'],
    enunciado: html`
<ul>
  <li>Turnero. El sistema debe permitir ingresar un DNI y un nombre, con un botón de «grabar turno».</li>
  <li>El sistema inserta el turno en una tabla de turnos, incluyendo la fecha y la hora de grabación.</li>
  <li>En otra ventana, que es la que se muestra en un televisor de pantalla grande, se muestra el listado ordenado de personas en cola, aún no atendidas.</li>
  <li>La primera persona del listado se muestra de manera diferenciada, con el mensaje de «Turno actual».</li>
  <li>La ventana tiene un botón con el texto «SIGUIENTE» que al apretarlo marca la fila del turno actual como atendida y actualiza la pantalla.</li>
</ul>
<p>Ejemplo del flujo:</p>
<ol>
  <li>Llega Juan: se ingresa al sistema.</li>
  <li>Llega Pedro: se graba el turno en el sistema.</li>
  <li>Llega Luis: se graba el turno en el sistema.</li>
</ol>
<p>Al ver el monitor: <b>Turno actual</b> (label): Juan. <b>Siguientes</b> (JTable): Pedro, Luis.</p>
<p>Luego de presionar el botón «SIGUIENTE» se muestra: <b>Turno actual</b>: Pedro. <b>Siguientes</b>: Luis.</p>`,
    analisis: html`
<p>Es una <strong>cola</strong>: el primero que llega es el primero que se atiende (FIFO). Lo nuevo del ejercicio es que hay <strong>dos ventanas</strong> que muestran los mismos datos.</p>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Grabar turno con fecha y hora</td><td><code>new Turno(dni, nombre, LocalDateTime.now())</code>. En la base, la columna tiene <code>DEFAULT CURRENT_TIMESTAMP</code>: la pone el servidor.</td></tr>
    <tr><td>Cola ordenada, sin atendidos</td><td>Los turnos con <code>atendido = false</code>, ordenados por fecha y hora de grabación.</td></tr>
    <tr><td>Turno actual diferenciado</td><td>El primero de la cola va en un <code>JLabel</code> con letra grande; el resto, en la <code>JTable</code> de «Siguientes».</td></tr>
    <tr><td>SIGUIENTE</td><td>Marca como atendido al turno actual y refresca. Si la cola está vacía, avisa.</td></tr>
    <tr><td>Que las dos ventanas coincidan</td><td>Las dos usan el <strong>mismo objeto</strong> <code>Turnero</code>. Sin base, la ventana de carga le avisa al monitor que se actualice. Con base, el monitor puede estar en otra computadora, así que se refresca solo cada 3 segundos con un <code>javax.swing.Timer</code>.</td></tr>
  </tbody>
</table>
<div class="note"><strong>Supuesto agregado:</strong> un mismo DNI no puede estar dos veces en la cola al mismo tiempo.</div>`,
    uml: {
      label: 'Diagrama de clases del turnero',
      classes: [
        { id: 'T', name: 'Turno', x: 10, y: 10, attrs: ['- id: int', '- dni: int', '- nombre: String', '- fechaHora: LocalDateTime', '- atendido: boolean'], methods: ['+ atender(): void', '+ getters'] },
        { id: 'R', name: 'Turnero', x: 380, y: 10, attrs: ['- turnos: ArrayList<Turno>'], methods: ['+ grabar(dni: int, nombre: String): Turno', '+ enCola(): ArrayList<Turno>', '+ actual(): Turno', '+ siguiente(): void'] },
        { id: 'C', name: 'VentanaCarga', x: 10, y: 210, attrs: ['- turnero: Turnero', '- monitor: VentanaMonitor'], methods: ['- grabar(): void'] },
        { id: 'M', name: 'VentanaMonitor', x: 380, y: 210, attrs: ['- turnero: Turnero', '- lblActual: JLabel', '- tabla: JTable'], methods: ['+ actualizar(): void', '- siguiente(): void'] }
      ],
      rels: [
        { from: 'T', to: 'R', type: 'agregacion', m1: '0..*', m2: '1' },
        { from: 'C', to: 'R', type: 'asociacion', dir: true },
        { from: 'M', to: 'R', type: 'asociacion', dir: true },
        { from: 'C', to: 'M', type: 'asociacion', dir: true, label: 'avisa' }
      ]
    },
    mvc: { vista: 'VCarga + VMonitor', ctrl: 'ControladorTurnero', modelo: 'Turnero', dao: 'TurnoDAO', entidad: 'Turno' },
    demo: 'turnero',
    res1: {
      intro: html`<p><code>Main</code> crea <strong>un</strong> <code>Turnero</code> y se lo pasa a las dos ventanas. La de carga recibe además al monitor para avisarle que se actualice después de grabar.</p>`,
      files: [
        ['Turno.java', J`
import java.time.LocalDateTime;

public class Turno {
    private int id;
    private int dni;
    private String nombre;
    private LocalDateTime fechaHora;      // cuándo se grabó el turno
    private boolean atendido;

    public Turno(int id, int dni, String nombre, LocalDateTime fechaHora, boolean atendido) {
        if (dni <= 0) throw new IllegalArgumentException("DNI inválido");
        if (nombre == null || nombre.trim().isEmpty()) throw new IllegalArgumentException("Falta el nombre");
        this.id = id;
        this.dni = dni;
        this.nombre = nombre.trim();
        this.fechaHora = fechaHora;
        this.atendido = atendido;
    }

    public void atender() {
        if (atendido) throw new IllegalStateException(nombre + " ya fue atendido");
        atendido = true;
    }

    public int getId() { return id; }
    public int getDni() { return dni; }
    public String getNombre() { return nombre; }
    public LocalDateTime getFechaHora() { return fechaHora; }
    public boolean isAtendido() { return atendido; }
}`],
        ['Turnero.java', J`
import java.time.LocalDateTime;
import java.util.ArrayList;

public class Turnero {
    private ArrayList<Turno> turnos = new ArrayList<>();
    private int ultimoId = 0;

    public Turno grabar(int dni, String nombre) {
        for (Turno t : enCola()) {
            if (t.getDni() == dni) throw new IllegalArgumentException(t.getNombre() + " ya está en la cola");
        }
        Turno t = new Turno(ultimoId + 1, dni, nombre, LocalDateTime.now(), false);
        turnos.add(t);
        ultimoId++;
        return t;
    }

    // Los que esperan, en orden de llegada
    public ArrayList<Turno> enCola() {
        ArrayList<Turno> r = new ArrayList<>();
        for (Turno t : turnos) if (!t.isAtendido()) r.add(t);
        r.sort((a, b) -> a.getId() - b.getId());          // el id crece con el orden de llegada
        return r;
    }

    public Turno actual() {
        ArrayList<Turno> cola = enCola();
        return cola.isEmpty() ? null : cola.get(0);
    }

    public void siguiente() {
        Turno t = actual();
        if (t == null) throw new IllegalStateException("No hay nadie esperando");
        t.atender();
    }
}`],
        ['VentanaCarga.java', J`
import java.awt.*;
import javax.swing.*;

public class VentanaCarga extends JFrame {
    private Turnero turnero;
    private VentanaMonitor monitor;

    private JTextField txtDni = new JTextField(9);
    private JTextField txtNombre = new JTextField(14);
    private JButton btnGrabar = new JButton("Grabar turno");

    public VentanaCarga(Turnero turnero, VentanaMonitor monitor) {
        super("Turnero: carga");
        this.turnero = turnero;
        this.monitor = monitor;
        setLayout(new FlowLayout(FlowLayout.LEFT));
        add(new JLabel("DNI")); add(txtDni);
        add(new JLabel("Nombre")); add(txtNombre);
        add(btnGrabar);
        btnGrabar.addActionListener(e -> grabar());
        setSize(520, 90);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    private void grabar() {
        try {
            Turno t = turnero.grabar(Integer.parseInt(txtDni.getText().trim()), txtNombre.getText());
            JOptionPane.showMessageDialog(this, "Turno grabado: " + t.getNombre() + " (" + t.getFechaHora().toLocalTime().withNano(0) + ")");
            txtDni.setText("");
            txtNombre.setText("");
            monitor.actualizar();                 // la otra ventana muestra los mismos datos
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "El DNI tiene que ser un número");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }
}`],
        ['VentanaMonitor.java', J`
import java.awt.*;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaMonitor extends JFrame {
    private Turnero turnero;

    private JLabel lblActual = new JLabel("Turno actual: —", SwingConstants.CENTER);
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Siguientes" }, 0);
    private JTable tabla = new JTable(modelo);
    private JButton btnSiguiente = new JButton("SIGUIENTE");

    public VentanaMonitor(Turnero turnero) {
        super("Turnero: pantalla");
        this.turnero = turnero;
        lblActual.setFont(new Font("SansSerif", Font.BOLD, 44));      // diferenciado: letra grande
        lblActual.setOpaque(true);
        lblActual.setBackground(new Color(255, 236, 179));
        tabla.setFont(new Font("SansSerif", Font.PLAIN, 24));
        tabla.setRowHeight(34);
        btnSiguiente.setFont(new Font("SansSerif", Font.BOLD, 20));
        add(lblActual, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(btnSiguiente, BorderLayout.SOUTH);
        btnSiguiente.addActionListener(e -> siguiente());
        setSize(700, 520);
        setLocation(560, 0);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        actualizar();
    }

    private void siguiente() {
        try {
            turnero.siguiente();
            actualizar();
        } catch (IllegalStateException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    public void actualizar() {
        ArrayList<Turno> cola = turnero.enCola();
        lblActual.setText("Turno actual: " + (cola.isEmpty() ? "—" : cola.get(0).getNombre()));
        modelo.setRowCount(0);
        for (int i = 1; i < cola.size(); i++) {           // desde el segundo: el primero ya está arriba
            modelo.addRow(new Object[] { cola.get(i).getNombre() });
        }
    }
}`],
        ['Main.java', J`
import javax.swing.SwingUtilities;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            Turnero turnero = new Turnero();                         // un solo turnero para las dos ventanas
            VentanaMonitor monitor = new VentanaMonitor(turnero);
            VentanaCarga carga = new VentanaCarga(turnero, monitor);
            monitor.setVisible(true);
            carga.setVisible(true);
        });
    }
}`]
      ]
    },
    res2: {
      intro: html`<p><code>Turno</code> es la de la resolución 1. Un controlador maneja las dos vistas (<code>VCarga</code> y <code>VMonitor</code>) y también escucha a un <code>javax.swing.Timer</code> que dispara cada 3 segundos con la acción <code>REFRESCAR</code>: así el monitor muestra los turnos aunque se graben desde otra computadora. La fecha y hora de grabación las pone la base (<code>DEFAULT CURRENT_TIMESTAMP</code>).</p>`,
      files: [
        ['turnero.sql', J`
CREATE DATABASE turnero;
USE turnero;

CREATE TABLE turnos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dni INT NOT NULL,
    nombre VARCHAR(60) NOT NULL,
    fecha_hora DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,     -- momento de la grabación
    atendido BOOLEAN NOT NULL DEFAULT FALSE
);`],
        conexion('turnero'),
        ['TurnoDAO.java', J`
import java.sql.*;
import java.util.ArrayList;

public class TurnoDAO {

    public void insertar(Turno t) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("INSERT INTO turnos (dni, nombre) VALUES (?, ?)")) {
            ps.setInt(1, t.getDni());
            ps.setString(2, t.getNombre());
            ps.executeUpdate();                 // fecha_hora y atendido toman su valor por defecto
        }
    }

    public boolean estaEnCola(int dni) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("SELECT COUNT(*) FROM turnos WHERE dni = ? AND atendido = FALSE")) {
            ps.setInt(1, dni);
            try (ResultSet rs = ps.executeQuery()) {
                rs.next();
                return rs.getInt(1) > 0;
            }
        }
    }

    public ArrayList<Turno> enCola() throws SQLException {
        ArrayList<Turno> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener();
             Statement st = con.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM turnos WHERE atendido = FALSE ORDER BY fecha_hora, id")) {
            while (rs.next()) {
                lista.add(new Turno(rs.getInt("id"), rs.getInt("dni"), rs.getString("nombre"),
                        rs.getTimestamp("fecha_hora").toLocalDateTime(), false));
            }
        }
        return lista;
    }

    public void marcarAtendido(int id) throws SQLException {
        try (Connection con = Conexion.obtener();
             PreparedStatement ps = con.prepareStatement("UPDATE turnos SET atendido = TRUE WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }
}`],
        ['Turnero.java', J`
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;

public class Turnero {
    private TurnoDAO dao = new TurnoDAO();

    public void grabar(int dni, String nombre) throws SQLException {
        Turno t = new Turno(0, dni, nombre, LocalDateTime.now(), false);       // valida los datos
        if (dao.estaEnCola(dni)) throw new IllegalArgumentException(t.getNombre() + " ya está en la cola");
        dao.insertar(t);
    }

    public ArrayList<Turno> enCola() throws SQLException { return dao.enCola(); }

    public void siguiente() throws SQLException {
        ArrayList<Turno> cola = dao.enCola();
        if (cola.isEmpty()) throw new IllegalStateException("No hay nadie esperando");
        dao.marcarAtendido(cola.get(0).getId());
    }
}`],
        ['VCarga.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import javax.swing.*;

public class VCarga extends JFrame {
    private JTextField txtDni = new JTextField(9);
    private JTextField txtNombre = new JTextField(14);
    private JButton btnGrabar = new JButton("Grabar turno");

    public VCarga() {
        super("Turnero: carga (MVC)");
        setLayout(new FlowLayout(FlowLayout.LEFT));
        add(new JLabel("DNI")); add(txtDni);
        add(new JLabel("Nombre")); add(txtNombre);
        add(btnGrabar);
        btnGrabar.setActionCommand("GRABAR");
        setSize(520, 90);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getDni() { return txtDni.getText().trim(); }
    public String getNombre() { return txtNombre.getText(); }
    public void setControlador(ActionListener c) { btnGrabar.addActionListener(c); }

    public void limpiar() {
        txtDni.setText("");
        txtNombre.setText("");
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['VMonitor.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VMonitor extends JFrame {
    private JLabel lblActual = new JLabel("Turno actual: —", SwingConstants.CENTER);
    private DefaultTableModel modelo = new DefaultTableModel(new Object[] { "Siguientes" }, 0);
    private JTable tabla = new JTable(modelo);
    private JButton btnSiguiente = new JButton("SIGUIENTE");

    public VMonitor() {
        super("Turnero: pantalla (MVC)");
        lblActual.setFont(new Font("SansSerif", Font.BOLD, 44));
        lblActual.setOpaque(true);
        lblActual.setBackground(new Color(255, 236, 179));
        tabla.setFont(new Font("SansSerif", Font.PLAIN, 24));
        tabla.setRowHeight(34);
        btnSiguiente.setFont(new Font("SansSerif", Font.BOLD, 20));
        add(lblActual, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(btnSiguiente, BorderLayout.SOUTH);
        btnSiguiente.setActionCommand("SIGUIENTE");
        setSize(700, 520);
        setLocation(560, 0);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public void setControlador(ActionListener c) { btnSiguiente.addActionListener(c); }

    public void mostrar(ArrayList<Turno> cola) {
        lblActual.setText("Turno actual: " + (cola.isEmpty() ? "—" : cola.get(0).getNombre()));
        modelo.setRowCount(0);
        for (int i = 1; i < cola.size(); i++) modelo.addRow(new Object[] { cola.get(i).getNombre() });
    }

    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorTurnero.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import javax.swing.Timer;

public class ControladorTurnero implements ActionListener {
    private Turnero modelo;
    private VCarga carga;
    private VMonitor monitor;

    public ControladorTurnero(Turnero modelo, VCarga carga, VMonitor monitor) throws SQLException {
        this.modelo = modelo;
        this.carga = carga;
        this.monitor = monitor;
        carga.setControlador(this);
        monitor.setControlador(this);
        Timer reloj = new Timer(3000, this);          // cada 3 segundos llama a actionPerformed
        reloj.setActionCommand("REFRESCAR");
        reloj.start();
        refrescar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "GRABAR":
                    modelo.grabar(Integer.parseInt(carga.getDni()), carga.getNombre());
                    carga.limpiar();
                    break;
                case "SIGUIENTE":
                    modelo.siguiente();
                    break;
                // "REFRESCAR" no hace nada más que refrescar
            }
            refrescar();
        } catch (NumberFormatException ex) {
            carga.error("El DNI tiene que ser un número");
        } catch (IllegalArgumentException ex) {
            carga.error(ex.getMessage());
        } catch (IllegalStateException ex) {
            monitor.error(ex.getMessage());
        } catch (SQLException ex) {
            carga.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private void refrescar() throws SQLException {
        monitor.mostrar(modelo.enCola());
    }
}`],
        ['Main.java', J`
import java.sql.SQLException;
import javax.swing.JOptionPane;
import javax.swing.SwingUtilities;

public class Main {
    public static void main(String[] args) {
        SwingUtilities.invokeLater(() -> {
            VCarga carga = new VCarga();
            VMonitor monitor = new VMonitor();
            try {
                new ControladorTurnero(new Turnero(), carga, monitor);
            } catch (SQLException ex) {
                JOptionPane.showMessageDialog(null, "No se pudo conectar con la base: " + ex.getMessage());
            }
            monitor.setVisible(true);
            carga.setVisible(true);
        });
    }
}`]
      ]
    },
    tips: html`<ul>
<li>Dos ventanas que muestran lo mismo tienen que compartir el <strong>mismo objeto</strong> de datos. Si cada una hiciera <code>new Turnero()</code>, cada una tendría su propia cola.</li>
<li>«Ordenado» en una cola significa por orden de llegada: <code>ORDER BY fecha_hora, id</code> (el <code>id</code> desempata dos turnos grabados en el mismo segundo).</li>
<li>Para que el label se vea «diferenciado»: <code>setFont(new Font("SansSerif", Font.BOLD, 44))</code>, y si hace falta <code>setOpaque(true)</code> + <code>setBackground(...)</code>.</li>
<li><code>javax.swing.Timer</code> (no <code>java.util.Timer</code>) ejecuta su acción en el hilo de Swing, así que puede tocar la ventana sin problemas.</li></ul>`
  });

  // ===================================================================== Empanadas
  PDP.ejercicios.push({
    id: 'empanadas', tipo: 'parcial', n: 12,
    title: 'Venta de empanadas',
    sub: 'Alta, modificación y baja de pedidos con promo por docena del mismo tipo, envío gratis desde $20.000 y total del día.',
    conceptos: ['Cálculo derivado', 'División entera y resto', 'Constantes', 'ArrayList', 'JTable', 'Selección de fila', 'MVC', 'UPDATE', 'DELETE'],
    enunciado: html`
<ul>
  <li>Sistema de venta de empanadas. Se pueden llevar empanadas de carne y de pollo.</li>
  <li>Registrar quién compra y qué compra. Deben tener una ventana donde puedan registrar los pedidos (alta, modificación, eliminación) y visualizarlos en un JTable.</li>
  <li>Para que no sea un ejercicio mecánico, se le incorpora la siguiente inteligencia (lógica) al sistema:
    <ol>
      <li>Cada empanada sale $1000.</li>
      <li>Promo: la docena sale $10000.</li>
      <li>La promo se aplica solo para empanadas del mismo tipo.</li>
      <li>Si el total es mayor a $20000, el envío es gratuito; de lo contrario, el envío sale $2000.</li>
      <li>El sistema debe permitir listar los pedidos filtrados por fecha, totalizando las ventas del día.</li>
    </ol>
  </li>
</ul>
<p>Ejemplo: si llevo 30 empanadas de carne y 6 de pollo, el sistema debe calcular un total de $32.000 (el envío estaría bonificado en este caso).</p>`,
    analisis: html`
<p>La regla de precio de <strong>un tipo</strong> de empanada usa la división entera y el resto:</p>
<p class="center"><code>precio(cantidad) = (cantidad / 12) × 10000 + (cantidad % 12) × 1000</code></p>
<p>Comprobación con el ejemplo del enunciado:</p>
<table>
  <thead><tr><th></th><th>Cantidad</th><th>Docenas</th><th>Sueltas</th><th>Precio</th></tr></thead>
  <tbody>
    <tr><td>Carne</td><td>30</td><td>2 × $10.000</td><td>6 × $1.000</td><td>$26.000</td></tr>
    <tr><td>Pollo</td><td>6</td><td>0</td><td>6 × $1.000</td><td>$6.000</td></tr>
    <tr><td colspan="4">Subtotal $32.000 &gt; $20.000 → envío gratis</td><td><b>$32.000</b></td></tr>
  </tbody>
</table>
<p>«Solo para empanadas del mismo tipo» quiere decir que el precio se calcula <strong>por separado</strong> para cada tipo. Si se juntaran (36 empanadas = 3 docenas = $30.000), el ejemplo daría $30.000 y no $32.000.</p>
<table>
  <thead><tr><th>Requisito</th><th>Cómo se resuelve</th></tr></thead>
  <tbody>
    <tr><td>Quién compra y qué</td><td>Clase <code>Pedido</code>: cliente, fecha, cantidad de carne y de pollo.</td></tr>
    <tr><td>Precios y envío</td><td>Métodos <code>getSubtotal()</code>, <code>getEnvio()</code> y <code>getTotal()</code>, con los valores como constantes. Se <strong>calculan</strong>: no se guardan.</td></tr>
    <tr><td>Alta, modificación y baja</td><td>Al elegir una fila, sus datos pasan al formulario; <em>Modificar</em> reemplaza el pedido elegido y <em>Eliminar</em> lo borra.</td></tr>
    <tr><td>Listar por fecha con total</td><td>Filtro por fecha y un <code>JLabel</code> con la suma de los totales.</td></tr>
  </tbody>
</table>
<div class="note"><strong>Supuesto:</strong> «el total» del punto 4 es el de las empanadas, antes de sumar el envío. «Mayor a» es estricto: con exactamente $20.000 el envío se cobra.</div>`,
    uml: {
      label: 'Diagrama de clases de la venta de empanadas',
      classes: [
        { id: 'P', name: 'Pedido', x: 10, y: 10, attrs: ['+ PRECIO_UNIDAD: double = 1000 {static}', '+ PRECIO_DOCENA: double = 10000 {static}', '+ ENVIO: double = 2000 {static}', '+ MINIMO_ENVIO_GRATIS: double = 20000 {static}', '- id: int', '- cliente: String', '- fecha: LocalDate', '- carne: int', '- pollo: int'], methods: ['+ precio(cantidad: int): double {static}', '+ getSubtotal(): double', '+ getEnvio(): double', '+ getTotal(): double'] },
        { id: 'V', name: 'Ventas', x: 470, y: 10, attrs: ['- pedidos: ArrayList<Pedido>', '- ultimoId: int'], methods: ['+ agregar(p: Pedido): void', '+ modificar(p: Pedido): void', '+ eliminar(id: int): void', '+ listar(fecha: LocalDate): ArrayList<Pedido>', '+ total(lista): double {static}'] }
      ],
      rels: [{ from: 'P', to: 'V', type: 'agregacion', m1: '0..*', m2: '1' }]
    },
    mvc: { vista: 'VVentas', ctrl: 'ControladorVentas', modelo: 'Ventas', dao: 'PedidoDAO', entidad: 'Pedido' },
    demo: 'empanadas',
    res1: {
      intro: html`<p>Toda la «inteligencia» está en <code>Pedido</code>. <code>Ventas</code> le asigna un número a cada pedido para poder encontrarlo al modificarlo o borrarlo.</p>`,
      files: [
        ['Pedido.java', J`
import java.time.LocalDate;

public class Pedido {
    public static final double PRECIO_UNIDAD = 1000;
    public static final double PRECIO_DOCENA = 10000;
    public static final double ENVIO = 2000;
    public static final double MINIMO_ENVIO_GRATIS = 20000;     // si el subtotal es mayor, no se cobra envío

    private int id;
    private String cliente;
    private LocalDate fecha;
    private int carne;
    private int pollo;

    public Pedido(int id, String cliente, LocalDate fecha, int carne, int pollo) {
        if (cliente == null || cliente.trim().isEmpty()) throw new IllegalArgumentException("Falta el cliente");
        if (fecha == null) throw new IllegalArgumentException("Falta la fecha");
        if (carne < 0 || pollo < 0) throw new IllegalArgumentException("Las cantidades no pueden ser negativas");
        if (carne + pollo == 0) throw new IllegalArgumentException("El pedido tiene que tener al menos una empanada");
        this.id = id;
        this.cliente = cliente.trim();
        this.fecha = fecha;
        this.carne = carne;
        this.pollo = pollo;
    }

    // Precio de las empanadas de UN tipo: las docenas con promo y las sueltas a precio unitario
    public static double precio(int cantidad) {
        return (cantidad / 12) * PRECIO_DOCENA + (cantidad % 12) * PRECIO_UNIDAD;
    }

    // La promo es por tipo: se calcula por separado
    public double getSubtotal() { return precio(carne) + precio(pollo); }

    public double getEnvio() { return getSubtotal() > MINIMO_ENVIO_GRATIS ? 0 : ENVIO; }

    public double getTotal() { return getSubtotal() + getEnvio(); }

    public int getId() { return id; }
    public String getCliente() { return cliente; }
    public LocalDate getFecha() { return fecha; }
    public int getCarne() { return carne; }
    public int getPollo() { return pollo; }
}`],
        ['Ventas.java', J`
import java.time.LocalDate;
import java.util.ArrayList;

public class Ventas {
    private ArrayList<Pedido> pedidos = new ArrayList<>();
    private int ultimoId = 0;

    // Crea el pedido con su número; devuelve el pedido creado
    public Pedido agregar(String cliente, LocalDate fecha, int carne, int pollo) {
        Pedido p = new Pedido(ultimoId + 1, cliente, fecha, carne, pollo);
        pedidos.add(p);
        ultimoId++;
        return p;
    }

    // p trae el id del pedido a reemplazar y los datos nuevos
    public void modificar(Pedido p) {
        for (int i = 0; i < pedidos.size(); i++) {
            if (pedidos.get(i).getId() == p.getId()) {
                pedidos.set(i, p);
                return;
            }
        }
        throw new IllegalArgumentException("No existe el pedido " + p.getId());
    }

    public void eliminar(int id) {
        if (!pedidos.removeIf(p -> p.getId() == id)) throw new IllegalArgumentException("No existe el pedido " + id);
    }

    // fecha en null: todos
    public ArrayList<Pedido> listar(LocalDate fecha) {
        ArrayList<Pedido> r = new ArrayList<>();
        for (Pedido p : pedidos) {
            if (fecha == null || p.getFecha().equals(fecha)) r.add(p);
        }
        return r;
    }

    public static double total(ArrayList<Pedido> lista) {
        double t = 0;
        for (Pedido p : lista) t += p.getTotal();
        return t;
    }
}`],
        ['VentanaVentas.java', J`
import java.awt.*;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VentanaVentas extends JFrame {
    private Ventas ventas = new Ventas();
    private ArrayList<Pedido> mostrados = new ArrayList<>();
    private LocalDate filtro = null;            // null: se muestran todos

    private JTextField txtCliente = new JTextField(12);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JTextField txtCarne = new JTextField(3);
    private JTextField txtPollo = new JTextField(3);
    private JButton btnAgregar = new JButton("Agregar");
    private JButton btnModificar = new JButton("Modificar");
    private JButton btnEliminar = new JButton("Eliminar");
    private JTextField txtFiltro = new JTextField(LocalDate.now().toString(), 9);
    private JButton btnDia = new JButton("Listar el día");
    private JButton btnTodos = new JButton("Ver todos");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "N.º", "Fecha", "Cliente", "Carne", "Pollo", "Empanadas", "Envío", "Total" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblTotal = new JLabel(" ");

    public VentanaVentas() {
        super("Venta de empanadas");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Cliente")); form.add(txtCliente);
        form.add(new JLabel("Fecha")); form.add(txtFecha);
        form.add(new JLabel("Carne")); form.add(txtCarne);
        form.add(new JLabel("Pollo")); form.add(txtPollo);
        form.add(btnAgregar); form.add(btnModificar); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Fecha")); abajo.add(txtFiltro);
        abajo.add(btnDia); abajo.add(btnTodos); abajo.add(lblTotal);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);

        btnAgregar.addActionListener(e -> agregar());
        btnModificar.addActionListener(e -> modificar());
        btnEliminar.addActionListener(e -> eliminar());
        btnDia.addActionListener(e -> listarDia());
        btnTodos.addActionListener(e -> { filtro = null; mostrar(); });
        tabla.getSelectionModel().addListSelectionListener(e -> cargarFila());
        setSize(960, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        mostrar();
    }

    private void agregar() {
        try {
            Pedido p = ventas.agregar(txtCliente.getText(), LocalDate.parse(txtFecha.getText().trim()), cantidad(txtCarne), cantidad(txtPollo));
            JOptionPane.showMessageDialog(this, "Pedido N.º " + p.getId() + ": total $" + p.getTotal()
                    + (p.getEnvio() == 0 ? " (envío bonificado)" : " (incluye $" + p.getEnvio() + " de envío)"));
            limpiar();
            mostrar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Las cantidades tienen que ser números enteros");
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void modificar() {
        Pedido elegido = elegido();
        if (elegido == null) return;
        try {
            ventas.modificar(new Pedido(elegido.getId(), txtCliente.getText(), LocalDate.parse(txtFecha.getText().trim()),
                    cantidad(txtCarne), cantidad(txtPollo)));
            limpiar();
            mostrar();
        } catch (NumberFormatException ex) {
            JOptionPane.showMessageDialog(this, "Las cantidades tienen que ser números enteros");
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage());
        }
    }

    private void eliminar() {
        Pedido elegido = elegido();
        if (elegido == null) return;
        int r = JOptionPane.showConfirmDialog(this, "¿Eliminar el pedido de " + elegido.getCliente() + "?", "Confirmar", JOptionPane.YES_NO_OPTION);
        if (r == JOptionPane.YES_OPTION) {
            ventas.eliminar(elegido.getId());
            limpiar();
            mostrar();
        }
    }

    private void listarDia() {
        try {
            filtro = LocalDate.parse(txtFiltro.getText().trim());
            mostrar();
        } catch (DateTimeParseException ex) {
            JOptionPane.showMessageDialog(this, "La fecha va como aaaa-mm-dd");
        }
    }

    private int cantidad(JTextField t) {           // vacío = 0
        return t.getText().trim().isEmpty() ? 0 : Integer.parseInt(t.getText().trim());
    }

    private Pedido elegido() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) {
            JOptionPane.showMessageDialog(this, "Elegí un pedido de la tabla");
            return null;
        }
        return mostrados.get(fila);
    }

    private void cargarFila() {
        int fila = tabla.getSelectedRow();
        if (fila == -1) return;
        Pedido p = mostrados.get(fila);
        txtCliente.setText(p.getCliente());
        txtFecha.setText(p.getFecha().toString());
        txtCarne.setText(String.valueOf(p.getCarne()));
        txtPollo.setText(String.valueOf(p.getPollo()));
    }

    private void mostrar() {
        mostrados = ventas.listar(filtro);
        modelo.setRowCount(0);
        for (Pedido p : mostrados) {
            modelo.addRow(new Object[] { p.getId(), p.getFecha(), p.getCliente(), p.getCarne(), p.getPollo(),
                    p.getSubtotal(), p.getEnvio(), p.getTotal() });
        }
        lblTotal.setText("   " + mostrados.size() + " pedidos   " + (filtro == null ? "Total" : "Ventas del " + filtro) + ": $" + Ventas.total(mostrados));
    }

    private void limpiar() {
        txtCliente.setText("");
        txtCarne.setText("");
        txtPollo.setText("");
        tabla.clearSelection();
    }
}`],
        main1('VentanaVentas')
      ]
    },
    res2: {
      intro: html`<p><code>Pedido</code> es la de la resolución 1. En la tabla se guardan solo los datos (cliente, fecha y cantidades); subtotal, envío y total se calculan en Java al leer. El número de pedido lo asigna la base con <code>AUTO_INCREMENT</code>.</p>`,
      files: [
        ['empanadas.sql', J`
CREATE DATABASE empanadas;
USE empanadas;

CREATE TABLE pedidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    cliente VARCHAR(60) NOT NULL,
    fecha DATE NOT NULL,
    carne INT NOT NULL DEFAULT 0,
    pollo INT NOT NULL DEFAULT 0
    -- los importes no se guardan: se calculan con las reglas de Pedido
);`],
        conexion('empanadas'),
        ['PedidoDAO.java', J`
import java.sql.*;
import java.time.LocalDate;
import java.util.ArrayList;

public class PedidoDAO {

    public void insertar(Pedido p) throws SQLException {
        String sql = "INSERT INTO pedidos (cliente, fecha, carne, pollo) VALUES (?, ?, ?, ?)";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, p.getCliente());
            ps.setDate(2, Date.valueOf(p.getFecha()));
            ps.setInt(3, p.getCarne());
            ps.setInt(4, p.getPollo());
            ps.executeUpdate();
        }
    }

    public void actualizar(Pedido p) throws SQLException {
        String sql = "UPDATE pedidos SET cliente = ?, fecha = ?, carne = ?, pollo = ? WHERE id = ?";
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setString(1, p.getCliente());
            ps.setDate(2, Date.valueOf(p.getFecha()));
            ps.setInt(3, p.getCarne());
            ps.setInt(4, p.getPollo());
            ps.setInt(5, p.getId());
            ps.executeUpdate();
        }
    }

    public void borrar(int id) throws SQLException {
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement("DELETE FROM pedidos WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }

    // fecha en null: todos
    public ArrayList<Pedido> listar(LocalDate fecha) throws SQLException {
        String sql = "SELECT * FROM pedidos" + (fecha == null ? "" : " WHERE fecha = ?") + " ORDER BY fecha, id";
        ArrayList<Pedido> lista = new ArrayList<>();
        try (Connection con = Conexion.obtener(); PreparedStatement ps = con.prepareStatement(sql)) {
            if (fecha != null) ps.setDate(1, Date.valueOf(fecha));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lista.add(new Pedido(rs.getInt("id"), rs.getString("cliente"), rs.getDate("fecha").toLocalDate(),
                            rs.getInt("carne"), rs.getInt("pollo")));
                }
            }
        }
        return lista;
    }
}`],
        ['Ventas.java', J`
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;

public class Ventas {
    private PedidoDAO dao = new PedidoDAO();

    public void agregar(Pedido p) throws SQLException { dao.insertar(p); }
    public void modificar(Pedido p) throws SQLException { dao.actualizar(p); }
    public void eliminar(int id) throws SQLException { dao.borrar(id); }
    public ArrayList<Pedido> listar(LocalDate fecha) throws SQLException { return dao.listar(fecha); }

    public static double total(ArrayList<Pedido> lista) {
        double t = 0;
        for (Pedido p : lista) t += p.getTotal();
        return t;
    }
}`],
        ['VVentas.java', J`
import java.awt.*;
import java.awt.event.ActionListener;
import java.time.LocalDate;
import java.util.ArrayList;
import javax.swing.*;
import javax.swing.table.DefaultTableModel;

public class VVentas extends JFrame {
    private JTextField txtCliente = new JTextField(12);
    private JTextField txtFecha = new JTextField(LocalDate.now().toString(), 9);
    private JTextField txtCarne = new JTextField(3);
    private JTextField txtPollo = new JTextField(3);
    private JButton btnAgregar = new JButton("Agregar");
    private JButton btnModificar = new JButton("Modificar");
    private JButton btnEliminar = new JButton("Eliminar");
    private JTextField txtFiltro = new JTextField(LocalDate.now().toString(), 9);
    private JButton btnDia = new JButton("Listar el día");
    private JButton btnTodos = new JButton("Ver todos");
    private DefaultTableModel modelo = new DefaultTableModel(
            new Object[] { "N.º", "Fecha", "Cliente", "Carne", "Pollo", "Empanadas", "Envío", "Total" }, 0);
    private JTable tabla = new JTable(modelo);
    private JLabel lblTotal = new JLabel(" ");
    private ArrayList<Pedido> mostrados = new ArrayList<>();

    public VVentas() {
        super("Venta de empanadas (MVC)");
        JPanel form = new JPanel(new FlowLayout(FlowLayout.LEFT));
        form.add(new JLabel("Cliente")); form.add(txtCliente);
        form.add(new JLabel("Fecha")); form.add(txtFecha);
        form.add(new JLabel("Carne")); form.add(txtCarne);
        form.add(new JLabel("Pollo")); form.add(txtPollo);
        form.add(btnAgregar); form.add(btnModificar); form.add(btnEliminar);
        JPanel abajo = new JPanel(new FlowLayout(FlowLayout.LEFT));
        abajo.add(new JLabel("Fecha")); abajo.add(txtFiltro);
        abajo.add(btnDia); abajo.add(btnTodos); abajo.add(lblTotal);
        add(form, BorderLayout.NORTH);
        add(new JScrollPane(tabla), BorderLayout.CENTER);
        add(abajo, BorderLayout.SOUTH);
        btnAgregar.setActionCommand("AGREGAR");
        btnModificar.setActionCommand("MODIFICAR");
        btnEliminar.setActionCommand("ELIMINAR");
        btnDia.setActionCommand("DIA");
        btnTodos.setActionCommand("TODOS");
        // Pasar la fila elegida al formulario es trabajo de la vista
        tabla.getSelectionModel().addListSelectionListener(e -> {
            int fila = tabla.getSelectedRow();
            if (fila == -1) return;
            Pedido p = mostrados.get(fila);
            txtCliente.setText(p.getCliente());
            txtFecha.setText(p.getFecha().toString());
            txtCarne.setText(String.valueOf(p.getCarne()));
            txtPollo.setText(String.valueOf(p.getPollo()));
        });
        setSize(960, 420);
        setLocationRelativeTo(null);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
    }

    public String getCliente() { return txtCliente.getText(); }
    public String getFecha() { return txtFecha.getText().trim(); }
    public String getCarne() { return txtCarne.getText().trim(); }
    public String getPollo() { return txtPollo.getText().trim(); }
    public String getFiltro() { return txtFiltro.getText().trim(); }
    public Pedido getElegido() {
        int fila = tabla.getSelectedRow();
        return fila == -1 ? null : mostrados.get(fila);
    }

    public void setControlador(ActionListener c) {
        for (JButton b : new JButton[] { btnAgregar, btnModificar, btnEliminar, btnDia, btnTodos }) b.addActionListener(c);
    }

    public void mostrar(ArrayList<Pedido> lista, String titulo) {
        mostrados = lista;
        modelo.setRowCount(0);
        for (Pedido p : lista) {
            modelo.addRow(new Object[] { p.getId(), p.getFecha(), p.getCliente(), p.getCarne(), p.getPollo(),
                    p.getSubtotal(), p.getEnvio(), p.getTotal() });
        }
        lblTotal.setText("   " + lista.size() + " pedidos   " + titulo + ": $" + Ventas.total(lista));
    }

    public boolean confirmar(String mensaje) {
        return JOptionPane.showConfirmDialog(this, mensaje, "Confirmar", JOptionPane.YES_NO_OPTION) == JOptionPane.YES_OPTION;
    }

    public void limpiar() {
        txtCliente.setText("");
        txtCarne.setText("");
        txtPollo.setText("");
        tabla.clearSelection();
    }

    public void aviso(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
    public void error(String mensaje) { JOptionPane.showMessageDialog(this, mensaje); }
}`],
        ['ControladorVentas.java', J`
import java.awt.event.ActionEvent;
import java.awt.event.ActionListener;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;

public class ControladorVentas implements ActionListener {
    private Ventas modelo;
    private VVentas vista;
    private LocalDate filtro = null;              // null: se muestran todos

    public ControladorVentas(Ventas modelo, VVentas vista) {
        this.modelo = modelo;
        this.vista = vista;
        vista.setControlador(this);
        refrescar();
    }

    @Override
    public void actionPerformed(ActionEvent e) {
        try {
            switch (e.getActionCommand()) {
                case "AGREGAR": {
                    Pedido p = leer(0);
                    modelo.agregar(p);
                    vista.aviso("Total $" + p.getTotal() + (p.getEnvio() == 0 ? " (envío bonificado)" : " (incluye $" + p.getEnvio() + " de envío)"));
                    vista.limpiar();
                    break;
                }
                case "MODIFICAR": {
                    Pedido elegido = vista.getElegido();
                    if (elegido == null) { vista.error("Elegí un pedido de la tabla"); return; }
                    modelo.modificar(leer(elegido.getId()));
                    vista.limpiar();
                    break;
                }
                case "ELIMINAR": {
                    Pedido elegido = vista.getElegido();
                    if (elegido == null) { vista.error("Elegí un pedido de la tabla"); return; }
                    if (vista.confirmar("¿Eliminar el pedido de " + elegido.getCliente() + "?")) {
                        modelo.eliminar(elegido.getId());
                        vista.limpiar();
                    }
                    break;
                }
                case "DIA": filtro = LocalDate.parse(vista.getFiltro()); break;
                case "TODOS": filtro = null; break;
            }
            refrescar();
        } catch (NumberFormatException ex) {
            vista.error("Las cantidades tienen que ser números enteros");
        } catch (DateTimeParseException ex) {
            vista.error("La fecha va como aaaa-mm-dd");
        } catch (IllegalArgumentException ex) {
            vista.error(ex.getMessage());
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }

    private Pedido leer(int id) {
        return new Pedido(id, vista.getCliente(), LocalDate.parse(vista.getFecha()), cantidad(vista.getCarne()), cantidad(vista.getPollo()));
    }

    private int cantidad(String texto) { return texto.isEmpty() ? 0 : Integer.parseInt(texto); }

    private void refrescar() {
        try {
            vista.mostrar(modelo.listar(filtro), filtro == null ? "Total" : "Ventas del " + filtro);
        } catch (SQLException ex) {
            vista.error("Error de base de datos: " + ex.getMessage());
        }
    }
}`],
        main('VVentas', 'ControladorVentas', 'Ventas')
      ]
    },
    tips: html`<ul>
<li>Con enteros, <code>/</code> es división entera (30 / 12 = 2) y <code>%</code> es el resto (30 % 12 = 6): justo lo que hace falta para separar docenas y sueltas.</li>
<li>Probá siempre la regla con el ejemplo del enunciado. Si sumás todas las empanadas juntas antes de aplicar la promo, el ejemplo da $30.000 y no $32.000: así se descubre el error.</li>
<li>Los importes no van en la tabla: si mañana cambia el precio, los pedidos viejos se recalcularían. Si el parcial pide conservar el precio de cada venta, ahí sí conviene guardar el total en la fila al momento de vender.</li>
<li>Para modificar, el pedido nuevo se crea con el <strong>mismo id</strong> que el elegido; así se sabe cuál reemplazar.</li></ul>`
  });
})();
