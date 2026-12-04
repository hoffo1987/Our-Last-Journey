EXTERNAL battle(id)
EXTERNAL fragment(id)
EXTERNAL sequence(id)
EXTERNAL music(cue)
EXTERNAL sfx(id)
EXTERNAL checkpoint(nome)
EXTERNAL camera(preset)
EXTERNAL walk(attore, x, z)
EXTERNAL play(attore, anim)
EXTERNAL fx(id)
EXTERNAL ending(id)
EXTERNAL fragment_state(id)
EXTERNAL nove_minutes()

VAR patto = false

=== function trovato(id) ===
~ return fragment_state(id) != "missing"
