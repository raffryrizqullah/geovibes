        let seconds = 5;
        const countdownEl = document.getElementById('countdown');
        const timerBarEl = document.getElementById('timer-bar');
        const logoutUrl = document.body.dataset.logoutUrl;

        const timer = setInterval(() => {
            seconds--;
            countdownEl.textContent = seconds;

            // Update progress bar
            const percentage = (seconds / 5) * 100;
            timerBarEl.style.width = percentage + '%';

            if (seconds <= 0) {
                clearInterval(timer);
                window.location.href = logoutUrl;
            }
        }, 1000);
