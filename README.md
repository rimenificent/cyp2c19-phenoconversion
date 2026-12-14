# Phenotype — CYP2C19 Research Explorer

A responsive, static website built from the CYP2C19 phenoconversion Python prototype.

## Run locally

You can open `index.html` directly in a browser, or run a local static server from this folder:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## What's included

- Patient profile explorer (diplotype, antidepressant substrate, concomitant modifiers)
- Linear, Bousman-style, and Hahn-style phenotype comparison
- Relative exposure estimate using the source prototype's fractional-clearance model
- Draft recommendation comparison for escitalopram and sertraline
- Virtual population simulation using the prototype's two scenario assumptions
- Methodology, source links, and visible research-scope limitations

## Important scientific boundary

This is an interface for an exploratory research prototype, not a validated clinical decision-support system. It is not intended for prescribing or patient-specific medical advice. Several parameters and mappings in the source Python scaffold are provisional or explicitly marked for verification. The UI preserves that status and labels recommendation text as draft. Adjusted-phenotype interpretations are not CPIC-validated recommendations.

## Implementation notes

The frontend is plain HTML, CSS, and JavaScript; it requires no build step, server, API key, database, or external runtime. Google Fonts are loaded from Google Fonts when internet access is available; system sans-serif fallbacks are provided.
