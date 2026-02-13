document.addEventListener('DOMContentLoaded', function() {
    // Toggle Password Visibility
    window.togglePasswordVisibility = function() {
        const passwordInput = document.getElementById('password');
        const icon = document.getElementById('visibility-icon');
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            icon.textContent = 'visibility_off';
        } else {
            passwordInput.type = 'password';
            icon.textContent = 'visibility';
        }
    };

    // Form Submit Animation
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            const btn = document.getElementById('login-btn');
            const spinner = document.getElementById('btn-spinner');

            if (btn && spinner) {
                // Prevent multiple submissions
                if (btn.disabled) {
                    e.preventDefault();
                    return;
                }

                // Show loading state
                btn.disabled = true;
                btn.classList.add('opacity-80', 'cursor-not-allowed');
                spinner.classList.remove('hidden');

                // Text change is optional, spinner is enough
            }
        });
    }

    // Auto-focus username if empty
    const usernameInput = document.getElementById('username');
    if (usernameInput && !usernameInput.value) {
        usernameInput.focus();
    }
});
