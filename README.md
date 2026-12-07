# ScholarIndia

A lightweight, client-side web application helping Indian college students discover scholarships across Central Government (NSP), AICTE/UGC, State Portals, Private/CSR foundations, and Educational Institutions.

## Features
- **Guided Eligibility Search Box**: Filter by educational qualification, course stream, social category, gender, annual family income, academic percentage, home state/domicile, provider type, and keywords.
- **Dynamic Summary Counters & Live Filtering**: Instant client-side matching without page reloads.
- **Detailed Scheme Modal**: Eligibility matrix, financial benefits, application window, numbered application procedure, interactive document checklist, and official portal links.
- **Personal Shortlist**: Bookmark scholarships and track document readiness using browser `localStorage`.

## Deploy Online with GitHub Pages

Because ScholarIndia uses pure HTML5, CSS3, and vanilla JavaScript with relative asset paths, it works directly on **GitHub Pages** with no build step:

1. Create a new public repository on [GitHub](https://github.com/new) (for example, `scholar-india`).
2. Upload all files and folders from this directory (`index.html`, `styles.css`, `.nojekyll`, `data/scholarships.js`, and `js/app.js`) to the repository's `main` branch.
3. Open **Settings → Pages** in the repository.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**, select **`main`** and **`/ (root)`**, and click **Save**.
5. After 1–2 minutes, GitHub Pages will publish your live URL at:
   `https://<your-github-username>.github.io/scholar-india/`
