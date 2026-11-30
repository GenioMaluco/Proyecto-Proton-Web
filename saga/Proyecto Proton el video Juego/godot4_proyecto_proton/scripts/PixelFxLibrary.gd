extends Node
class_name PixelFxLibrary
## Biblioteca Completa de los 244 Sprites por Defecto de PixelFX (gallery/index.html)
## Permite cargar y reproducir cualquier efecto o animación por su ID:
##   var tex = PixelFxLibrary.load_sheet("moves/sword-combo")
##   var meta = PixelFxLibrary.get_meta_info("scifi/tractor-beam")

const INDEX_PATH := "res://assets/sprites/pixelfx/index.json"
static var _catalog: Dictionary = {}

static func _ensure_loaded() -> void:
	if not _catalog.is_empty():
		return
	if not FileAccess.file_exists(INDEX_PATH):
		return
	var txt := FileAccess.get_file_as_string(INDEX_PATH)
	var arr = JSON.parse_string(txt)
	if typeof(arr) == TYPE_ARRAY:
		for item in arr:
			_catalog[item["id"]] = item

static func list_all_ids() -> Array:
	_ensure_loaded()
	return _catalog.keys()

static func get_meta_info(fx_id: String) -> Dictionary:
	_ensure_loaded()
	return _catalog.get(fx_id, {})

static func load_sheet(fx_id: String) -> Texture2D:
	var path := "res://assets/sprites/pixelfx/%s.png" % fx_id
	if ResourceLoader.exists(path):
		return load(path) as Texture2D
	return null
