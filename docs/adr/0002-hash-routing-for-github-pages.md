# Hash-based routing so deep links work on GitHub Pages

The Filter lives in the URL (`#/`, `#/active`, `#/completed`) using hash routing rather than clean path URLs. GitHub Pages has no server-side fallback, so a reload of `/todo-app/active` would 404; the alternative trick of copying `index.html` to `404.html` makes every deep link return a 404 status first. Hash URLs work everywhere with no tricks, at the cost of a less pretty URL. Revisit if the app moves to a host with SPA fallback.
