# Igal Vilensky's Portfolio

**Creative Technologist & Problem Solver**  
by Igal Vilensky

A modern, responsive portfolio showcasing my cross-functional approach to solving complex problems at the intersection of technology, creativity, and business. 🚀

## 📖 About

This is my personal portfolio website, built with Nuxt 4, Vue 3, and TypeScript. It showcases my unique background as a Creative Technologist with experience spanning software development, creative roles, and entrepreneurship. The site features:

- **Responsive Design**: Optimized for all devices with elegant mobile navigation
- **Dark Mode**: Seamless light/dark mode toggle using `@nuxtjs/color-mode`
- **Internationalization**: Multi-language support (English, German, Russian)
- **Modern UI**: Clean, professional design with custom color system and animations
- **Performance**: Fast loading with static site generation
- **Accessibility**: WCAG compliant with proper contrast and keyboard navigation

## 🛠️ Tech Stack

### Frontend

- **Framework**: Nuxt 4, Vue 3, TypeScript
- **Styling**: Tailwind CSS with custom design system
- **Icons**: Font Awesome 6
- **Fonts**: Inter (sans-serif), Playfair Display (headlines)

### Features & Modules

- **Internationalization**: `@nuxtjs/i18n` for multi-language support
- **Color Mode**: `@nuxtjs/color-mode` for dark/light theme switching
- **Animations**: GSAP for smooth interactions
- **Deployment**: Vercel with Nuxt/Nitro and selective prerendering

### Development Tools

- **Package Manager**: npm
- **Linting**: i18n-lint for translation files
- **Build Tool**: Nuxt 4 with Vite

## 🚀 Getting Started

To run this project locally:

1. **Clone the repository**:
   ```bash
   git clone https://github.com/igalVilensky/igal-portfolio.git
   cd igal-portfolio
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**: Visit http://localhost:3000 to view the portfolio.

5. **Build for production**:
   ```bash
   npm run build
   npm run preview
   ```

### Vercel

Use the Nuxt framework preset with its default build and output settings. If a
custom build command is needed, use `npm run build`. Clear any static output
override so Vercel picks up Nitro's server functions and prerendered pages.

Set `GROQ_API_KEY` in the Vercel project's Production environment and in Preview
if AI is needed there. For local development, set it in the ignored `.env` file.
Both AI routes read it server-side at request time.

Verify the production domain in Vercel before updating `i18n.baseUrl` and the
portfolio URL in the contact and knowledge data.

## 📂 Project Structure

```text
├── app/
│ ├── components/ # Reusable Vue components
│ │ ├── Navbar.vue # Minimal site navigation
│ │ ├── Footer.vue # Minimal global footer
│ │ ├── home/ # Homepage sections
│ │ ├── lab/ # Interactive lab tools
│ │ └── *.vue # Active page support components and visualizers
│ ├── pages/ # App routes
│ │ ├── index.vue # Homepage
│ │ ├── about.vue # About page with profile
│ │ ├── case-studies/ # Work index and case-study documents
│ │ ├── ai-compliance-compass.vue # AI compliance tool
│ │ ├── contact.vue # Contact page
│ │ ├── education.vue # Education page
│ │ ├── experience.vue # Experience page
│ │ └── experiments.vue # Lab experiments
│ ├── layouts/ # Page layouts
│ └── composables/ # Vue composables
├── assets/ # Static assets
├── i18n/ # Internationalization files
│ └── locales/ # Translation files (en, de, ru)
├── public/ # Public assets
│ ├── profile.jpeg # Profile image
│ ├── experience-logos/ # Company and education logos
│ ├── *.jpeg # Referenced project images
│ └── *.pdf # CV and certificate documents
├── nuxt.config.ts # Nuxt configuration
├── tailwind.config.js # Tailwind CSS with custom design system
├── package.json # Dependencies and scripts
└── README.md # This file
```

🎨 Design System
The portfolio uses a custom design system with:

Color Palette
Primary: Blue tones (#5D5CDE) for main actions and branding

Secondary: Charcoal tones for backgrounds and text

Accent: Coral red (#FF6B6B) for highlights and CTAs

Neutral: Gray scales for supporting elements

Typography
Headlines: Playfair Display for elegant, professional appearance

Body: Inter for optimal readability and modern feel

Components
Consistent spacing system (section-y, section-x)

Responsive container widths

Smooth animations and transitions

🌍 Internationalization
The portfolio supports multiple languages:

🇬🇧 English (default)

🇩🇪 German

🇷🇺 Russian

Translation files are managed through @nuxtjs/i18n with automatic browser language detection.

📱 Featured Projects
Family Space
Tech: Nuxt, Vue 3, TypeScript, Firebase, Tailwind CSS

Live Demo: my-nest.netlify.app

Description: Comprehensive family organization app with shared calendars and task management

Cannabis Order System
Tech: Next.js, React, TypeScript, Tailwind CSS

Live Demo: canordersystem.netlify.app

Description: Specialized e-commerce platform for cannabis products

📫 Contact
Email: vilenskyigal@gmail.com

Phone: +49 178 3099433

LinkedIn: linkedin.com/in/igal-vilensky

GitHub: github.com/igalVilensky


📄 License
This project is open source and available under the MIT License.

Built with ❤️ by Igal Vilensky
