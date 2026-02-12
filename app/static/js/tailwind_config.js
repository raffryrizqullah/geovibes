// Global Tailwind Configuration
// Orange-Yellow Palette: 60-30-10 Rule
// 60% Neutral (slate), 30% Primary (orange), 10% Accent (yellow)

tailwind.config = {
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                // Primary Brand Colors (30%)
                "primary": "#ff8800",          // Dark Orange
                "primary-light": "#ffb700",    // Amber Flame
                "primary-dark": "#ff7b00",     // Harvest Orange
                "primary-muted": "#ffa200",    // Amber Glow

                // Accent Colors (10%)
                "accent": "#ffea00",           // Sunbeam Yellow
                "accent-light": "#ffdd00",     // Bright Gold
                "accent-warm": "#ffc300",      // School Bus Yellow

                // Neutral Base (60%)
                "secondary": "#F1F5F9",
                "background-light": "#F8FAFC", // Used in supervisor
                // Note: login.html used #f6f8f6 for background-light. The supervisor one #F8FAFC is standard slate-50.
                // I'll keep the supervisor one as it's cleaner, but maybe add an alias if needed.
                // Or just stick to one. #F8FAFC is better.
                "background-dark": "#0F172A",
                "surface-light": "#FFFFFF",
                "surface-dark": "#1E293B",

                // Action/Status Colors
                "action-green": "#13ec5b",
                "action-green-dark": "#0fb946",

                // Status Colors (retained/standardized)
                "optimal": "#2ECC71",          // Green
                "stable": "#3498DB",           // Blue
                "warning": "#ff9500",          // Deep Saffron (from palette)
                "critical": "#E74C3C",         // Red
            },
            fontFamily: {
                "display": ["Inter", "sans-serif"]
            },
            boxShadow: {
                'soft': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
                'card': '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
            },
        },
    },
}
