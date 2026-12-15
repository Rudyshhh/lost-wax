# Lost Wax

A virtual lost-wax casting workshop, at night by the fire. Make a small bronze the old way: shape a figure in warm wax, wrap it in clay, melt the wax out, pour in molten metal, and break the mould to find your bronze.

**Try it live:** https://rudyshhh.github.io/lost-wax/

![Lost Wax](cover.jpg)

**Open it:** in a headset's browser (press Enter VR), or on any computer or phone. This folder is the whole site: `index.html`, `app.js` and the `type` folder.

1. **Shape.** Choose a clay core, a figure or an animal. Press a sheet of warm wax over it, then pick pieces from the tray (head, arms, legs, ears, coils, beads) and press them on wherever you like.
2. **Wrap.** A wax rod and a cup go on top. Dip it in fine clay slip, then pat on coarse clay all round until no wax shows.
3. **Heat.** Put the mould on the grate, cup down. Pump the bellows. The wax melts and drips out of the channel.
4. **Pour.** Lift the crucible of glowing bronze and tip it into the cup until the cup is full.
5. **Break.** When it has cooled, tap the clay until it cracks away. The bronze inside is the exact shape you made, because it is cast from your own wax pieces. Hold it up and turn it in the firelight.

## Controls
| | Headset | Screen |
|---|---|---|
| Pick up, press, use | Point and pull the trigger, or pinch. Touching things works too | Click or tap |
| Turn the figure | Right stick, or the arrows beside it | Drag |
| Take the last piece off | B or Y | Z, or the button |
| Pour | Tip your hand over the cup, or point at the mould and hold the trigger | Press and hold on the mould |
| Break | Swing the hammer at the mould, or point and pull the trigger | Click the mould |
| Do the next thing for me | | Space |

## How it is made
Everything is code: no models, pictures or recordings. `src/figure.js` makes the wax pieces and works out where a pressed piece sits on the surface; it also keeps the figure as a set of simple shapes, so `src/mould.js` can wrap a lump of clay round it and cut the lump in advance into the pieces it will break into (the cracks you see are the lines it really breaks along). `src/mats.js` holds the wax, clay and bronze shaders, `src/fire.js` the flames and embers, `src/stage.js` the yard, `src/work.js` the order of the work and everything you can touch, `src/words.js` the captions, and `src/sound.js` makes every sound from oscillators and noise: a low drone, the fire, wax being pressed, clay being patted, wax dripping into the coals, metal pouring and clay cracking. Built with three.js and WebXR.

Headsets and phones get lighter materials and no shadows. Tested from start to finish with an emulated Quest 3 and its controllers (pointing, touching, tipping the crucible by hand, swinging the hammer) and on a desktop window, and measured on a laptop's built-in graphics; not yet tested on a real headset.

Build: `npm i`, then `npx esbuild src/app.js --bundle --format=esm --minify --outfile=app.js`.

## Is it true?
The workshop is virtual and much simplified; real casting takes much longer, and real fire and molten metal are dangerous without training. The history in the captions is kept to well-known facts: lost-wax casting is still practised by Dhokra casters in central and eastern India, the Dancing Girl of Mohenjo-daro is a lost-wax bronze more than four thousand years old, and the Chola bronzes of South India were cast from wax models, a craft still carried on in Swamimalai. See the Wikipedia pages on [lost-wax casting](https://en.wikipedia.org/wiki/Lost-wax_casting), [Dhokra](https://en.wikipedia.org/wiki/Dhokra), the [Dancing Girl](https://en.wikipedia.org/wiki/Dancing_Girl_(prehistoric_sculpture)), [Chola art](https://en.wikipedia.org/wiki/Chola_art) and [Swamimalai](https://en.wikipedia.org/wiki/Swamimalai).

The lettering is IM Fell DW Pica and Alegreya Sans, both under the SIL Open Font License (the licences are in `type/`).

Made by Rudraksh Mehta with Claude Code.
