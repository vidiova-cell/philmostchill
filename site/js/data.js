/*
 * philmostchill – Inhalte (Kategorien, Texte, Über Phil)
 * Wird über die Admin-Oberfläche (/admin/) gepflegt. Format: reines JSON
 * nach "window.PMC = " – bitte beim Bearbeiten von Hand gültiges JSON lassen.
 *
 * pos / posNarrow = Position des Sterns (0–1) auf breiten bzw. Hochkant-Bildschirmen
 * coords          = fiktive Himmelskoordinaten, nur Deko
 */
window.PMC = {
  "site": {
    "name": "philmostchill",
    "tagline": "Fotografie zwischen Licht und Schatten."
  },
  "categories": [
    {
      "id": "natur",
      "name": "Nature",
      "color": "#012f7b",
      "description": "Alles, was ohne uns schon schön war.",
      "coords": "RA 03h 47m · DEK +24°",
      "pos": {
        "x": 0.14,
        "y": 0.23
      },
      "posNarrow": {
        "x": 0.2,
        "y": 0.2
      }
    },
    {
      "id": "stadt",
      "name": "Architecture",
      "color": "#b51a00",
      "description": "",
      "coords": "RA 10h 08m · DEK +11°",
      "pos": {
        "x": 0.45,
        "y": 0.15
      },
      "posNarrow": {
        "x": 0.72,
        "y": 0.15
      }
    },
    {
      "id": "nacht",
      "name": "Darkness",
      "color": "#000000",
      "description": "Wenn das Licht ausgeht ",
      "coords": "RA 18h 36m · DEK +38°",
      "pos": {
        "x": 0.83,
        "y": 0.24
      },
      "posNarrow": {
        "x": 0.78,
        "y": 0.69
      }
    },
    {
      "id": "menschen",
      "name": "Humans",
      "color": "#ff9fc8",
      "description": "No Caption needed ",
      "coords": "RA 05h 55m · DEK +07°",
      "pos": {
        "x": 0.62,
        "y": 0.87
      },
      "posNarrow": {
        "x": 0.22,
        "y": 0.72
      }
    },
    {
      "id": "unterwegs",
      "name": "On the run",
      "color": "#f4f1ea",
      "description": "Die Erde steht nie still",
      "coords": "RA 06h 45m · DEK −16°",
      "pos": {
        "x": 0.2,
        "y": 0.79
      },
      "posNarrow": {
        "x": 0.36,
        "y": 0.87
      }
    }
  ],
  "about": {
    "pos": {
      "x": 0.88,
      "y": 0.79
    },
    "posNarrow": {
      "x": 0.8,
      "y": 0.855
    },
    "title": "Phil",
    "text": [
      "Immer auf der Suche nach Balance: zwischen Licht und Schatten, Ruhe und Bewegung, Plan und Zufall."
    ],
    "contact": [
      {
        "label": "E-Mail",
        "href": "mailto:philmostchill@icloud.com"
      }
    ]
  },
  "legal": {
    "name": "Philip Hernandez",
    "street": "Stiefmütterchenweg",
    "city": "22607",
    "email": "philmostchill@icloud.com",
    "phone": ""
  },
  "protection": {
    "watermark": true,
    "watermarkText": "© philmostchill",
    "watermarkStyle": "diagonal",
    "noDownload": true
  },
  "moon": {
    "pos": {
      "x": 0.93,
      "y": 0.13
    },
    "posNarrow": {
      "x": 0.87,
      "y": 0.37
    },
    "size": 84,
    "sizeNarrow": 60
  },
  "dark": {
    "enabled": true
  }
};
