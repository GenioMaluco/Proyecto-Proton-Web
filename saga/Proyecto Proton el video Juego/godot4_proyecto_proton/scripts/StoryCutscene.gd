extends CanvasLayer
class_name StoryCutscene
## Gestor de escenas de historia (Cutscenes) usando las ilustraciones oficiales
## copiadas dentro de res://assets/fondos_capitulos/ y res://assets/retratos_personajes/.

signal cutscene_finished(sequence_id: String)

const SEQUENCES := {
	"intro": [
		{
			"chapter": "Cap. 0 — Nacimiento: Hospital Nocturno en Alerta",
			"speaker": "Don Paco (Protón)",
			"bg": "res://assets/fondos_capitulos/cap_00.jpg",
			"portrait": "res://assets/retratos_personajes/don_paco.jpg",
			"text": "«El rayo de luz nos ha teletransportado al interior del hospital durante la tormenta. Entramos sin armas: debemos abrirnos paso por Urgencias y encontrar nuestro equipo.»"
		},
		{
			"chapter": "Cap. 0 — El Bebé en el Ala de Maternidad",
			"speaker": "Francisco «Cisco» Miranda",
			"bg": "res://assets/fondos_capitulos/cap_00.jpg",
			"portrait": "res://assets/retratos_personajes/cisco.jpg",
			"text": "«¡Criaturas nocturnas han invadido los pasillos del hospital! Debemos encontrar el arma en el Armero Médico, resolver el puzzle de la Incubadora para rescatar al bebé y escapar en el vehículo blanco.»"
		}
	],
	"baby_saved": [
		{
			"chapter": "Ala de Maternidad — ¡Bebé Rescatado!",
			"speaker": "Nawa (Protón 2)",
			"bg": "res://assets/fondos_capitulos/cap_00.jpg",
			"portrait": "res://assets/retratos_personajes/nawa.jpg",
			"text": "«¡Código biomédico desbloqueado! Tenemos al bebé a salvo en nuestros brazos. ¡Rápido, corre hacia la salida donde aguarda el vehículo blanco!»"
		}
	],
	"victory": [
		{
			"chapter": "¡Escape Completado en el Vehículo Blanco!",
			"speaker": "Don Paco & Cisco",
			"bg": "res://assets/fondos_capitulos/cap_01.jpg",
			"portrait": "res://assets/retratos_personajes/cisco.jpg",
			"text": "«¡Subimos al vehículo blanco con el bebé a salvo y dejamos atrás el hospital en medio de la tormenta! Has superado la Pantalla 1-1 del Mundo 1.»"
		}
	]
}

var active_sequence: String = ""
var slide_index: int = 0

func play_sequence(seq_id: String) -> void:
	if not SEQUENCES.has(seq_id):
		return
	active_sequence = seq_id
	slide_index = 0
	visible = true
	get_tree().paused = true

func next_slide() -> void:
	var list: Array = SEQUENCES.get(active_sequence, [])
	slide_index += 1
	if slide_index >= list.size():
		visible = false
		get_tree().paused = false
		emit_signal("cutscene_finished", active_sequence)
