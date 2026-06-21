-- Datos iniciales para desarrollo y pruebas de la app móvil
USE lote_db;

-- País
INSERT IGNORE INTO paises (numero, nombre, nombreCorto, capital, nacionalidad, idiomas)
VALUES (32, 'Argentina', 'AR', 'Buenos Aires', 'Argentina', 'Español');

-- Empleado verificador / revisor
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (1, '20000001', 'Ana', 'Verificadora', 'Av. Corrientes 1000', 'activo');

INSERT IGNORE INTO empleados (identificador, cargo)
VALUES (1, 'Verificador KYC');

INSERT IGNORE INTO sectores (identificador, nombreSector, codigoSector, responsableSector)
VALUES (1, 'Verificación', 'VER', 1);

-- Subastador
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (2, '20000002', 'Carlos', 'Rematador', 'Av. Santa Fe 2000', 'activo');

INSERT IGNORE INTO subastadores (identificador, matricula, region)
VALUES (2, 'MAT-001', 'CABA');

-- Dueño de piezas de demo
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (3, '30000003', 'María', 'Coleccionista', 'Palermo, CABA', 'activo');

INSERT IGNORE INTO duenios (identificador, numeroPais, verificacionFinanciera, verificacionJudicial, calificacionRiesgo, verificador)
VALUES (3, 32, 'si', 'si', 2, 1);

-- Seguro demo
INSERT IGNORE INTO seguros (nroPoliza, compania, polizaCombinada, importe)
VALUES ('POL-DEMO-001', 'Seguros Loté', 'no', 50000.00);

-- Subastas abiertas (fechas futuras y una expirada para probar auto-cierre y compra TPO)
INSERT IGNORE INTO subastas (
  identificador, nombre, fecha, hora, estado, subastador, ubicacion,
  capacidadAsistentes, tieneDeposito, seguridadPropia, categoria, moneda,
  streaming_url, fecha_cierre
) VALUES
(1, 'Subasta Plata — Arte & Antigüedades', DATE_ADD(CURDATE(), INTERVAL 15 DAY), '18:00:00', 'abierta', 2,
 'Salón Loté, Av. Alvear 1200', 120, 'si', 'si', 'plata', 'ARS',
 'https://www.youtube.com/watch?v=live', DATE_ADD(NOW(), INTERVAL 7 DAY)),
(2, 'Subasta Oro — Coleccionables', DATE_ADD(CURDATE(), INTERVAL 20 DAY), '20:00:00', 'abierta', 2,
 'Salón Loté, Av. Alvear 1200', 80, 'si', 'si', 'oro', 'USD',
 'https://www.youtube.com/watch?v=live', DATE_ADD(NOW(), INTERVAL 14 DAY)),
(3, 'Subasta Común — Objetos varios', DATE_ADD(CURDATE(), INTERVAL 12 DAY), '17:00:00', 'abierta', 2,
 'Depósito Norte, Vicente López', 60, 'si', 'no', 'comun', 'ARS',
 NULL, DATE_ADD(NOW(), INTERVAL 30 DAY)),
(4, 'Subasta Especial Expirada (TPO Demo)', DATE_SUB(CURDATE(), INTERVAL 1 DAY), '12:00:00', 'abierta', 2,
 'Salón Loté, Av. Alvear 1200', 50, 'si', 'si', 'especial', 'ARS',
 NULL, DATE_SUB(NOW(), INTERVAL 1 HOUR));

-- Productos y catálogos
INSERT IGNORE INTO productos (
  identificador, titulo, fecha, disponible, descripcionCatalogo, descripcionCompleta,
  revisor, duenio, seguro, estado_solicitud, declaracion_legal
) VALUES
(1, 'Jarra de plata colonial', CURDATE(), 'si', 'Jarra de plata repujada siglo XIX',
 'Jarra de plata con marcas de platero. Estado conservado.', 1, 3, 'POL-DEMO-001', 'aceptado', 1),
(2, 'Reloj de pared art déco', CURDATE(), 'si', 'Reloj pendular francés',
 'Reloj de pared art déco con caja de nogal y esfera original.', 1, 3, NULL, 'aceptado', 1),
(3, 'Set de té inglesa', CURDATE(), 'si', 'Juego de té de 18 piezas',
 'Porcelana inglesa con detalles dorados. Completo.', 1, 3, NULL, 'aceptado', 1),
(4, 'Lámpara de mesa vintage', CURDATE(), 'si', 'Lámpara de bronce con pantalla de tela',
 'Lámpara de mesa años 40 en buen estado de conservación.', 1, 3, NULL, 'aceptado', 1);

-- Nuevos productos de colección
INSERT IGNORE INTO productos (
  identificador, titulo, fecha, disponible, descripcionCatalogo, descripcionCompleta,
  revisor, duenio, seguro, estado_solicitud, declaracion_legal,
  multipieza, cantidad_piezas, es_especial
) VALUES
(6, 'Juego de té victoriano (18 piezas)', CURDATE(), 'si', 'Juego de té de plata y porcelana victorianos (18 piezas)',
 'Juego de té victoriano compuesto por 18 piezas en excelente estado, tetera, azucarera y tazas.',
 1, 3, NULL, 'aceptado', 1, 1, 18, 0),
(7, 'Pintura al óleo de Quinquela Martín', CURDATE(), 'si', 'Óleo sobre lienzo de Quinquela Martín',
 'Obra original certificada del reconocido pintor Benito Quinquela Martín, representando el puerto de La Boca.',
 1, 3, 'POL-DEMO-001', 'aceptado', 1, 0, 1, 1),
(8, 'Sillón de diseño Charles Eames', CURDATE(), 'si', 'Lounge Chair Charles Eames original',
 'Sillón y otomana Charles Eames tapizado en cuero negro con madera de nogal, diseño clásico del siglo XX.',
 1, 3, NULL, 'aceptado', 1, 0, 1, 1),
(9, 'Vajilla de porcelana Limoges (24 piezas)', CURDATE(), 'si', 'Vajilla de porcelana francesa Limoges',
 'Vajilla de mesa completa compuesta por 24 piezas de porcelana fina Limoges con bordes de oro.',
 1, 3, NULL, 'aceptado', 1, 1, 24, 0);

-- Catálogos
INSERT IGNORE INTO catalogos (identificador, descripcion, subasta, responsable)
VALUES
(1, 'Catálogo Subasta Plata', 1, 1),
(2, 'Catálogo Subasta Oro', 2, 1),
(3, 'Catálogo Subasta Común', 3, 1),
(4, 'Catálogo Subasta Expirada', 4, 1);

-- Items de catálogo
INSERT IGNORE INTO itemsCatalogo (identificador, catalogo, producto, precioBase, comision, subastado)
VALUES
(1, 1, 1, 10000.00, 1000.00, 'no'),
(2, 1, 2, 25000.00, 2500.00, 'no'),
(3, 2, 3, 5000.00, 500.00, 'no'),
(4, 3, 4, 3500.00, 350.00, 'no'),
(6, 4, 6, 15000.00, 1500.00, 'no'), -- in expired subasta 4 (no bids, should be bought by company)
(7, 2, 7, 120000.00, 12000.00, 'no'), -- in oro subasta 2
(8, 3, 8, 45000.00, 4500.00, 'no'), -- in comun subasta 3
(9, 1, 9, 35000.00, 3500.00, 'no'); -- in plata subasta 1

-- Asociaciones de pieza actual de subastas
UPDATE subastas SET pieza_actual_id = 1 WHERE identificador = 1;
UPDATE subastas SET pieza_actual_id = 3 WHERE identificador = 2;
UPDATE subastas SET pieza_actual_id = 4 WHERE identificador = 3;
UPDATE subastas SET pieza_actual_id = 6 WHERE identificador = 4;

-- ── Usuarios demo (contraseña: Demo1234!) ─────────────────────

-- Empresa compradora (TPO: compra al precio base si no hay pujas)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (99, '30999999999', 'Loté', 'SA', 'Av. Alvear 1200', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (99, 32, 'si', 'platino', 1);

-- Empleado verificador / KYC (id 20)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (20, '20123456', 'Lucía', 'Pendiente', 'Caballito, CABA', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (20, 32, 'no', 'comun', 1);

INSERT IGNORE INTO documentos_cliente (cliente_id, tipo, ruta) VALUES
(20, 'dni_frente', 'uploads/dni/demo-frente.jpg'),
(20, 'dni_dorso', 'uploads/dni/demo-dorso.jpg');

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (2, 'pendiente@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 20, 'verified');

-- Postor original (Pedro Postor - id 3, cliente 21, categoria plata)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (21, '20987654', 'Pedro', 'Postor', 'Villa Crespo, CABA', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (21, 32, 'si', 'plata', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (3, 'postor@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 21, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (1, 3, 'credit_card', 'Visa ****4242', 'ARS', 'Visa', '4242', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, bank_name, account_number, verificado, is_active)
VALUES (2, 3, 'bank_account', 'Banco Galicia ****4242', 'ARS', 'Banco Galicia', '123456/99', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 1 WHERE id = 3;

-- Pujas para que postor califique a plata (>=3 subastas)
INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (91, 591, 21, 1, 0);
INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (92, 592, 21, 2, 0);
INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (93, 593, 21, 3, 0);
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (91, 91, 1, 11000.00, 'no');
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (92, 92, 3, 5200.00, 'no');
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (93, 93, 4, 3800.00, 'no');

-- ── Nuevos perfiles solicitados por el usuario ────────────────

-- 1. comun_pago@lote.app (Verificado con medio de pago, 0 pujas -> comun)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (30, '30000030', 'Lucio', 'ComunPago', 'Av. Belgrano 100', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (30, 32, 'si', 'comun', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (30, 'comun_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 30, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (10, 30, 'credit_card', 'Visa ****0001', 'ARS', 'Visa', '0001', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 10 WHERE id = 30;


-- 2. comun_sin_pago@lote.app (Sin medios de pago -> comun)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (31, '30000031', 'Marcos', 'ComunSinPago', 'Av. Belgrano 200', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (31, 32, 'si', 'comun', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (31, 'comun_sin_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 31, 'verified');


-- 3. especial_pago@lote.app (Especial con medio de pago y 1 puja -> especial)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (32, '30000032', 'Elena', 'EspecialPago', 'Av. Belgrano 300', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (32, 32, 'si', 'especial', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (32, 'especial_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 32, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, bank_name, account_number, verificado, is_active)
VALUES (11, 32, 'bank_account', 'Banco Galicia ****0002', 'ARS', 'Banco Galicia', '123456/7', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 11 WHERE id = 32;

INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (102, 502, 32, 3, 0);
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (102, 102, 4, 3900.00, 'no');


-- 4. plata_pago@lote.app (Plata con 2 medios de pago de distinto tipo y pujas en 3 subastas -> plata)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (33, '30000033', 'Damian', 'PlataPago', 'Av. Belgrano 400', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (33, 32, 'si', 'plata', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (33, 'plata_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 33, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, bank_name, account_number, verificado, is_active)
VALUES (12, 33, 'bank_account', 'Banco Frances ****0003', 'ARS', 'Banco Frances', '987654/3', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (120, 33, 'credit_card', 'Visa ****0003', 'ARS', 'Visa', '0003', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 12 WHERE id = 33;

INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (103, 503, 33, 1, 0);
INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (104, 504, 33, 2, 0);
INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado) VALUES (105, 505, 33, 3, 0);
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (103, 103, 1, 13100.00, 'no');
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (104, 104, 3, 5600.00, 'no');
INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador) VALUES (105, 105, 4, 4300.00, 'no');


-- 5. oro_pago@lote.app (Oro con 3 tipos de medios y 1 ganada -> oro)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (34, '30000034', 'Sofia', 'OroPago', 'Av. Belgrano 500', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (34, 32, 'si', 'oro', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (34, 'oro_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 34, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (13, 34, 'credit_card', 'Amex ****0004', 'USD', 'Amex', '0004', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, bank_name, account_number, verificado, is_active)
VALUES (130, 34, 'bank_account', 'Banco Galicia ****0004', 'ARS', 'Banco Galicia', '123456/8', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, monto_reservado, verificado, is_active)
VALUES (131, 34, 'certified_check', 'Cheque verificado USD 10000', 'USD', 10000.00, 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 13 WHERE id = 34;

INSERT IGNORE INTO registroDeSubasta (subasta, duenio, producto, cliente, importe, comision, pagado, fecha_limite_pago, estado_entrega)
VALUES (3, 3, 4, 34, 4500.00, 450.00, 1, NOW(), 'entregado');


-- 6. platino_pago@lote.app (Platino con 3 tipos de medios y 3 ganadas -> platino)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (35, '30000035', 'Esteban', 'PlatinoPago', 'Av. Belgrano 600', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (35, 32, 'si', 'platino', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (35, 'platino_pago@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 35, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (14, 35, 'credit_card', 'Mastercard ****0005', 'ARS', 'Mastercard', '0005', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, bank_name, account_number, verificado, is_active)
VALUES (140, 35, 'bank_account', 'Banco Frances ****0005', 'ARS', 'Banco Frances', '987654/4', 1, 1);

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, monto_reservado, verificado, is_active)
VALUES (141, 35, 'certified_check', 'Cheque verificado ARS 100000', 'ARS', 100000.00, 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 14 WHERE id = 35;

INSERT IGNORE INTO registroDeSubasta (subasta, duenio, producto, cliente, importe, comision, pagado, fecha_limite_pago, estado_entrega)
VALUES (1, 3, 1, 35, 12000.00, 1200.00, 1, NOW(), 'entregado');
INSERT IGNORE INTO registroDeSubasta (subasta, duenio, producto, cliente, importe, comision, pagado, fecha_limite_pago, estado_entrega)
VALUES (1, 3, 2, 35, 27000.00, 2700.00, 1, NOW(), 'entregado');
INSERT IGNORE INTO registroDeSubasta (subasta, duenio, producto, cliente, importe, comision, pagado, fecha_limite_pago, estado_entrega)
VALUES (2, 3, 3, 35, 6000.00, 600.00, 1, NOW(), 'entregado');


-- 7. usuario_multado@lote.app (Tiene multa no vencida)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (36, '30000036', 'Tomas', 'Multado', 'Av. Belgrano 700', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (36, 32, 'si', 'comun', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (36, 'usuario_multado@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 36, 'verified');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (15, 36, 'credit_card', 'Visa ****0006', 'ARS', 'Visa', '0006', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 15 WHERE id = 36;

INSERT IGNORE INTO multas (id, cliente_id, monto, descripcion, fecha_limite, pagada, registro_id)
VALUES (1, 36, 1000.00, 'Multa 10% por impago pendiente (no vencida)', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 0, NULL);


-- 8. usuario_bloqueado@lote.app (Tiene multa vencida y cuenta en estado blocked)
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (37, '30000037', 'Camila', 'Bloqueada', 'Av. Belgrano 800', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (37, 32, 'si', 'comun', 1);

INSERT IGNORE INTO usuarios_app (id, email, password, cliente_id, status)
VALUES (37, 'usuario_bloqueado@lote.app', '$2a$10$n1q0GsXP.wwCRjQyrYiJgeaX..VWfSMIVyKFP0o2Bq7OhVQprS7ry', 37, 'blocked');

INSERT IGNORE INTO medios_pago (id, usuario_id, tipo, label, currency, card_brand, card_last4, verificado, is_active)
VALUES (16, 37, 'credit_card', 'Visa ****0007', 'ARS', 'Visa', '0007', 1, 1);

UPDATE usuarios_app SET medio_pago_default_id = 16 WHERE id = 37;

INSERT IGNORE INTO multas (id, cliente_id, monto, descripcion, fecha_limite, pagada, registro_id)
VALUES (2, 37, 1500.00, 'Multa 10% por impago vencida (bloqueado)', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 0, NULL);


-- ── Demás datos complementarios ───────────────────────────────

-- Artículo en revisión para panel admin
INSERT IGNORE INTO productos (
  identificador, titulo, fecha, disponible, descripcionCatalogo, descripcionCompleta,
  revisor, duenio, seguro, estado_solicitud, declaracion_legal
) VALUES
(5, 'Candelabro de cristal', CURDATE(), 'no', 'Candelabro de cristal tallado',
 'Candelabro de cristal con cinco brazos, origen europeo.',
 'Pieza de herencia familiar.', 1, 3, 'en_revision', 1);

-- Puja inicial demo en subasta 1
INSERT IGNORE INTO personas (identificador, documento, nombre, apellido, direccion, estado)
VALUES (10, '40000010', 'Juan', 'Postor', 'Belgrano, CABA', 'activo');

INSERT IGNORE INTO clientes (identificador, numeroPais, admitido, categoria, verificador)
VALUES (10, 32, 'si', 'plata', 1);

INSERT IGNORE INTO asistentes (identificador, numeroPostor, cliente, subasta, conectado)
VALUES (1, 101, 10, 1, 0);

INSERT IGNORE INTO pujos (identificador, asistente, item, importe, ganador)
VALUES (1, 1, 1, 12000.00, 'no');

-- Fotos de demostración
INSERT IGNORE INTO fotos (identificador, producto, ruta, orden) VALUES
(1, 1, 'uploads/demo/auction-1.webp', 1),
(2, 1, 'uploads/demo/auction-2.webp', 2),
(3, 2, 'uploads/demo/auction-2.webp', 1),
(4, 2, 'uploads/demo/auction-3.webp', 2),
(5, 3, 'uploads/demo/auction-3.webp', 1),
(6, 3, 'uploads/demo/auction-5.webp', 2),
(7, 4, 'uploads/demo/auction-4.webp', 1),
(8, 4, 'uploads/demo/auction-5.webp', 2),
(9, 6, 'uploads/demo/auction-3.webp', 1),
(10, 6, 'uploads/demo/auction-5.webp', 2),
(11, 7, 'uploads/demo/auction-1.webp', 1),
(12, 7, 'uploads/demo/auction-2.webp', 2),
(13, 8, 'uploads/demo/auction-4.webp', 1),
(14, 8, 'uploads/demo/auction-5.webp', 2),
(15, 9, 'uploads/demo/auction-3.webp', 1),
(16, 9, 'uploads/demo/auction-4.webp', 2);
