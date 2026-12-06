# 🏠 Fork U-House Card

> This is a fork of [silasmariusz/fork_u-house_card](https://github.com/silasmariusz/fork_u-house_card).
> It adds unit awareness (°F / mph installs), aspect-ratio sizing so the house is never cropped,
> and entity-driven image overlays (e.g. a vehicle on the driveway while someone is home).
> All credit for the card itself goes upstream.

![msedge_bNu5APEUJq](https://github.com/user-attachments/assets/8405dc20-4e71-4588-a56a-044292b8ab87)

An isometric, glassmorphism-styled Home Assistant Lovelace card: your house rendered per season,
time of day and weather, with animated rain, snow, fog, stars and clouds on top, room temperature
badges, and a one-line "storyteller" advisory built from your weather and air sensors.

"Fork U" means I DON'T FCKING CARE, you have to mod this card as you need. (Weather effects based on Prism).

## ✅ What you need

**Required**

| Thing | Why |
|---|---|
| `weather.*` entity (Met.no, OpenWeatherMap, Google Weather, ...) | Picks the weather variant of the house image, drives the animations and the advisory |
| `sensor.season` from the **Season** integration | Picks the season variant. English and Polish state names are understood |
| `sun.sun` | Day / night switch for the image and the night dimming |
| At least one temperature sensor | The `rooms` list must exist, even with a single entry |
| The house images (see [Images](#images)) | Without them the card is an empty box |

**Optional, but each one unlocks something**

| Entity | Unlocks |
|---|---|
| Cloud coverage sensor (0-100 %) | Cloud density. Without it the sky is cloud-free unless the weather state says otherwise |
| Wind speed + wind bearing sensors | Direction and speed of clouds, rain and snow, and the wind-chill advisory. Falls back to the weather entity's `wind_speed` / `wind_bearing` attributes, then to a fixed westerly breeze |
| UV index sensor | "UV high" advisory above 6 |
| PM2.5 / AQI sensor | Air-quality advisories above 50 and 100 |
| Pollen sensor (text `high` / `very_high` / `extreme` / `red`, or a number above 50) | Pollen advisory |
| An `input_boolean` for party / gaming mode | The ambient light overlay |
| `person.*` or any other entity | Image overlays (vehicles on the driveway, lights, decorations) |

## ✨ Features

* **🧠 Smart advisor:** one sentence built from storms, air quality, pollen, rain or snow in the next three forecast slots, current rain or snow, UV, wind chill, cold or heat, in that priority order. Falls back to a "comfortable conditions" line.
* **🌦️ Prism weather engine:** rain and snow particles, stars on clear nights, fog on foggy weather and on rainy or cloudy nights, clouds scaled by coverage, lightning flashes, all steered by real wind data.
* **🌗 Day / night:** the house image switches to its night variant and dims slightly after sunset.
* **🎮 Gaming ambient mode:** a toggleable magenta / cyan / purple light overlay.
* **🌡️ Room badges:** positionable temperature badges, coloured cold / optimal / warm / hot.
* **🚗 Overlays:** extra images shown while an entity is in a given state, with weather and day / night variants.
* **🌍 English and Polish** text.

## 📥 Installation

### HACS (recommended)

1. HACS → **Frontend** → three-dot menu → **Custom repositories**.
2. Add `https://github.com/muhlman/house_card`, category **Lovelace**, then **Download**.
3. HACS registers the resource and installs to `config/www/community/house_card/`. Hard-refresh your browser.
4. Put your images in `config/www/house_card/images/` - **not** inside the HACS folder. HACS deletes and
   recreates `config/www/community/house_card/` on every update, and anything you stored there goes with it.

### Manual

1. Copy `fork_u-house_card.js` to `config/www/house_card/fork_u-house_card.js`.
2. Dashboard → Resources → add `/local/house_card/fork_u-house_card.js` as a **JavaScript module**.
3. Put your images in `config/www/house_card/images/` (the default `image_path`).

## ⚙️ Configuration

Every key the card reads is listed here. Anything else in the YAML is ignored.

```yaml
type: custom:fork-u-house-card
language: en                      # en (default) or pl

# --- Images ---
image_path: /local/house_card/images/   # default = config/www/house_card/images/ (outside the HACS folder)

# Weather variants are used automatically whenever the file exists, so just add images.
# To stop one from showing, turn it off (key order can be img_{season}_{time}_{weather}
# or img_{season}_{weather}_{time}):
# img_winter_night_hail: false     # never show winter_hail_night.png
# auto_weather_images: false       # upstream behaviour: only images with an explicit true are used

# --- Entities ---
weather_entity: weather.forecast_home          # required
season_entity: sensor.season                   # required
sun_entity: sun.sun                            # default sun.sun
cloud_coverage_entity: sensor.openweathermap_cloud_coverage
wind_speed_entity: sensor.wind_speed
wind_direction_entity: sensor.wind_bearing
uv_entity: sensor.uv_index
aqi_entity: sensor.waqi_pm2_5
pollen_entity: sensor.pollen_level
precipitation_entity: sensor.openweathermap_rain_intensity   # current rain rate (mm/h) for the rain advice
party_mode_entity: input_boolean.gaming_mode

# --- Units (normally auto-detected from Home Assistant) ---
# temperature_unit: "°F"          # or "°C"; include the degree sign
# wind_speed_unit: mph            # km/h, mph, m/s, kn, ft/s; overrides the unit the entity reports

# --- Animation ---
# battery_saver: true             # cap the animation at 20-30 FPS on touch screens (default: 60 FPS)

# --- Sizing ---
# aspect_ratio: "4:3"             # default; the card sets its height from its width
# height: 350                     # fixed height in px instead (the original, cropping behaviour)
# image_fit: contain              # letterbox instead of cover
# footer: overlay                 # float the advisory over the image (upstream look); default "below" keeps the image clear

# --- Testing (remove when done) ---
# test_weather_state: snowy       # forces the ANIMATIONS and advisory only; the house image
                                  # still follows weather_entity
# test_states:                    # pretend entities are in these states (overlays and events)
#   person.one: not_home
# test_date: "10-28"              # pretend today is this MM-DD (date-window overlays and events, Christmas)

# --- Room badges (required, at least one) ---
# x / y are percentages of the card, 0,0 top-left; the badge is centred on the point.
rooms:
  - name: Living Room
    entity: sensor.living_room_temperature
    x: 50
    y: 70
    weight: 1                     # 0 excludes the room from the home median (see note)
  - name: Outside
    entity: sensor.outdoor_temperature
    x: 50
    y: 8
    weight: 0

# --- Overlays (optional): transparent images drawn over the house ---
# Shown while the entity is in one of its states (default "home" for person / device_tracker,
# "on" for anything else) or while today is inside the from / to window (MM-DD, may wrap the year).
overlays:
  - entity: person.one
    image: vehicle_1_{weather}_{time}.png   # full-frame overlay: drawn exactly where it was generated
  - entity: person.two
    image: sprites/vehicle_2_{weather}_{time}.png   # positioned sprite: a cropped image placed by you
    x: 74                                   # centre, % of the card
    y: 66
    width: 16                               # % of the card width; height follows the image
    z: 5                                    # optional stacking; default = y, so lower objects draw in front
  - name: Halloween                       # decorations by date - the real weather stays underneath
    from: "10-24"
    to: "10-31"
    image: event_halloween_{time}.png
  - name: Birthday
    entity: input_boolean.birthday_party
    image: event_birthday_{season}_{time}.png

# --- Events (optional): replace the whole house image instead ---
# Same triggers as overlays. Use this only for scenes the overlays cannot carry.
events:
  - name: 4th of July
    from: "07-04"
    image: event_july4_{time}.png
# xmas: false                     # disable the built-in 14 Dec - 14 Jan Christmas image
```

Notes:

* The advisory footer sits below the image by default so nothing is covered; `footer: overlay` restores the
  upstream layout where it floats over the lower part of the picture.
* `title` is accepted but not displayed.
* The home-median pill that `weight` feeds is hidden by the card's CSS, so `weight` has no
  visible effect unless you re-enable `.median-pill`.
* Thresholds are defined in °C and km/h. The card reads Home Assistant's unit system and
  converts automatically, so °F / mph installs classify correctly and the advisory prints the
  native unit. Wind speed uses the unit the source reports (a sensor's `unit_of_measurement`, or
  the weather entity's `wind_speed_unit`) before Home Assistant's setting. Use the `*_unit` keys
  only to override that.

### How the house image is chosen

1. **Events** - the first entry in `events:` whose entity is in one of its states (default `on`), or
   whose `from` / `to` date window contains today, wins. Its `image` takes the same tokens and
   fallback as overlays; if none of its files exist the normal image is used.
2. **Christmas** - from 14 December to 14 January the image is `winter_xmas_{day|night}.png`
   unless `xmas: false`.
3. **Season** from `season_entity`, **time** from `sun_entity` (`below_horizon` = night).
4. **Weather** from `weather_entity`, mapped to a filename suffix:

   | Home Assistant state | Suffix |
   |---|---|
   | `lightning`, `lightning-rainy` | `lightning` |
   | `rainy`, `pouring` | `rainy` |
   | `snowy`, `snowy-rainy` | `snowy` |
   | `hail` | `hail` |
   | `fog` | `fog` |
   | `cloudy`, `partlycloudy` | `overcast` |
   | `sunny`, `clear-night`, `windy`, `exceptional` | *(none - base image)* |

5. If the suffix is set, the card tries `{season}_{suffix}_{time}.png` and shows it when the file
   exists, otherwise `{season}_{time}.png`. Setting `img_{season}_{time}_{suffix}: false` skips
   the weather image for that combination; `auto_weather_images: false` switches to the
   upstream opt-in behaviour where only flags set to `true` are used. Existence is checked by
   loading the image, and misses are remembered per page load, so reload after adding files.

### Overlays

Overlays are full-frame PNGs with transparency, the **same pixel size and camera as the house
images**, drawn between the house and the weather effects. Each is shown while its entity is in
one of the configured states, or while today falls inside its `from` / `to` window, or always if
it has neither. The examples above put a vehicle on the driveway while a person is home and
Halloween decorations on the house for the last week of October. Because the house image
underneath still follows season, weather and time, a two-file day/night decoration overlay gives
you every weather variation for free - this is the recommended way to do holidays. Any entity
works: a lit porch while a light is on, a bike while its tracker is home, a party while an
`input_boolean` is set.

**Full-frame or positioned.** Without `x` / `y` an overlay is a full-frame image drawn with the same
scaling as the house, so it lands exactly where it was generated. With `x` and `y` it becomes a
positioned sprite: a cropped image centred on that point and scaled to `width` percent of the card,
which you can move in config without regenerating. Isometric projection has no perspective, so a
sprite stays geometrically correct anywhere on the ground plane; only night lighting is subtly
position-dependent. Stacking follows `z`, defaulting to `y` so that whatever sits lower on screen
(nearer the camera) draws in front. Sprites assume the card is in aspect-ratio mode (the default);
with a fixed `height` the house is cropped and sprite positions shift with it.

Filename tokens: `{time}` → `day` / `night`; `{weather}` → the suffix from the table above
(empty for clear skies); `{season}` → `spring` / `summer` / `autumn` / `winter`. Missing
variants fall back: the weather token is dropped first, then the season. So on a snowy winter
night `vehicle_1_{season}_{weather}_{time}.png` tries `vehicle_1_winter_snowy_night.png`,
`vehicle_1_snowy_night.png`, `vehicle_1_winter_night.png`, `vehicle_1_night.png`. Only the plain
day and night files are required. Bare filenames resolve against `image_path`; paths starting
with `/` or `http` are used as-is. Misses are remembered per page load, so reload after adding files.

## Images

All images share one frame: same camera, position and scale as the master reference, 4:3
(the originals are 1448 × 1086), solid dark background for the houses, transparent background
for overlays. The full set the card can request is **58 files**:

| Category | Count | Files |
|---|---|---|
| Base | 8 | `{season}_{day\|night}.png` - clear skies; also the fallback for every missing variant |
| Weather | 48 | `{season}_{overcast\|rainy\|snowy\|fog\|lightning\|hail}_{day\|night}.png` |
| Christmas | 2 | `winter_xmas_day.png`, `winter_xmas_night.png` |

Every weather image is optional: if a file is missing the base image is used, and any one can be
switched off with its `img_*: false` flag.

Event decorations are overlays named `event_{name}_{day|night}.png`, or
`event_{name}_{season}_{day|night}.png` for events that can fall in any season (birthdays); the
same names work as full house renders for the `events:` config if you generate them that way. The
notebook can generate: july4, birthday, halloween, thanksgiving, new_year, easter, valentines,
st_patricks, graduation, game_day.

Overlay sets are per overlay, with only the plain day and night files required:
`vehicle_1_day.png`, `vehicle_1_night.png`, plus any of `vehicle_1_{overcast|rainy|snowy|fog|lightning|hail}_{day|night}.png`.

> The Colab notebook below generates this set (summer snow and winter hail are off by default, since
> they do not happen; a toggle adds them), the Christmas pair, optional event images, optional vehicle
> overlays, and the upstream gaming images if you want them. The older local script in `image_generation/` has not been updated for
> hail, the overcast mapping or overlays.

## 🖼️ Image Generation Workflow

### 🚀 Easy Generation with Google Colab (Recommended)

Generate all required house assets for free using Google's cloud infrastructure and the Gemini API. No installation required on your computer.

Both the Colab notebook and the local script need a Google API key. Create one at
<https://aistudio.google.com/apikey> (sign in with a Google account, click **Create API key**).
The free tier is enough for the whole image set; keep the key private and never commit it.

[![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/muhlman/house_card/blob/main/colab_generator/generate_house_assets.ipynb)

**Steps:**
1. Click the **Open in Colab** button above.
2. In step 1 paste your Google API key (from <https://aistudio.google.com/apikey>), or store it once in
   Colab's Secrets as `GOOGLE_API_KEY` and leave the field empty. Describe your
   house, pick a model (`gemini-nano-banana-2.1` by default) and, if you want driveway overlays,
   describe up to two vehicles, each with its own parking spot (e.g. left vs right garage door) so
   both can show at once. With vehicles set, the houses are generated with an empty driveway.
3. Upload photos of your house in step 2 and generate the master in step 4. Re-run until it looks right.
4. Run the remaining steps. Every output is resized to the master's size. Vehicles are added to
   your finished summer day and night images as local edits and cut out by difference, so they sit
   in the right place at the right scale; an optional per-vehicle region limits where changes are
   kept. Each vehicle is also saved as a cropped sprite in `sprites/` (all of its variants share one
   crop box), and the notebook prints the `x`, `y` and `width` that place it where it was generated.
   Step 8 shows thumbnails with the overlays composited on the house for checking.
5. Download the zip in step 9 and copy its contents into your `image_path` folder.

---

### Local Generation (Advanced)

The `image_generation/` folder holds the upstream local script (`generate_house_images.py`, legacy
`google-generativeai` SDK). It lags the notebook: no hail, no overcast mapping, no overlays. Export
the same Google API key as `GOOGLE_API_KEY` before running it.

### Output files

See [Images](#images) above for the full list of 58 files the card can use. The local script still
produces the older 42-file set (no hail) plus gaming variants the card ignores; prefer the notebook.

### Workflow

1. **Reference Images** – Place photos of your house in `image_generation/reference/` (Street View, Satellite).
2. **Master** – Generate the master reference image (Summer, Day, Sunny) and save as `image_generation/master/_master_reference.png`.
3. **Variants** – Run the script (`python generate_house_images.py`) or use `--export-prompts` to export prompts for manual use in [Gemini](https://gemini.google.com).
4. **Results** – Copy `image_generation/output/*.png` to the folder your `image_path` points at (default `config/www/house_card/images/`).

Details: [image_generation/README.md](image_generation/README.md)


## Note for me (reddit questions) answer:

To be honest this is only the one thing fine I was looking for years and finally it was even coded by AI. I did my changes ofcourse and fixes

First I used google street view to take screenshot of my house The Google Maps satellite view to capture roof of my house

I used only free version of Gemini and asked to generate me Sims4 and Sim City like but modern 3d isometric asset of my home in weather and season condition: xxxxx

Where xxx is winter/autumn/spring/summer (add season integration in ha first) Where xxx also contains day and night to generate lights on from the window rooms (you need night shade sensor or use sun sensor from integration) Basically at this step you don’t need to do EXTRAS!!!! I recommend to do this after a week after fine tuning ;). Go to CONTINUE part

EXTRAS generate above with fog using clouds around house for each season and day/night, also rainy useful for spring time and autumn with orange/brown 🍂🍁 around the house

EXTRA2: ask for Xmas season fun things like add Santa snowing from the roof, penguins and iglo on front of your house

EXTRA3: immersive mode, kids birthdays: asked to do synthwave colors, reflection, kid playing on sofa with a gamepad controller, flying Delorin from Back to the Future with lights on and big screen for my kiddo

CONTINUE You are almost done. Download your graphics and move now to free ChatGPT, create a prompt: Asked Gemini with PROMPT written bellow to generate images of my house, but the resolution is too low. (Prompt you used) and that’s all (attach images from Gemini)

You have graphics now. Nice.

Fork my repo on GitHub! Necessary because would be nice if you could edit text strings to much your requirements. If you are newbie use GitHub by web to fork and later to edit files and commit changes - seriously super easy.

https://github.com/silasmariusz/fork_u-house_card

Enjoy


# **🚀 AI ASSET GENERATOR**
> [!TIP]
> 
> You don't need to manually create 40+ images! 
> We have created a **Free AI Tool** that generates all weather, season, and day/night variants for you in minutes.
> 
> [![Open In Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/muhlman/house_card/blob/main/colab_generator/generate_house_assets.ipynb) <br> *(Click above to start generating for free!)*
>
> Howto:
> ![ezgif-84e148d15543d035](https://github.com/user-attachments/assets/97116b93-1bc0-44ff-9ddd-b01cb8389c41)
>
> Result:
> <img width="1344" height="768" alt="winter_lightning_day" src="https://github.com/user-attachments/assets/26b3a9fa-f3ad-48c3-9ec6-ea43631a1614" />
>
> Source data (google maps, and streatview)
> <img width="646" height="349" alt="roof" src="https://github.com/user-attachments/assets/5029ba36-28d9-4630-8d0a-cd20161ad65e" />
![optional](https://github.com/user-attachments/assets/c6e87b26-6a0a-4e23-b5ea-b67d547e5c3e)
![ang3](https://github.com/user-attachments/assets/ccdf5ff7-f45f-4761-a081-9e5d279f9381)
![ang2](https://github.com/user-attachments/assets/02c2b669-5126-41c8-9b81-3aa998973e4f)
![ang1](https://github.com/user-attachments/assets/30630e89-f732-4a04-8e5a-631dcc8be960)


