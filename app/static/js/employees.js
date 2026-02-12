        // Load employee data from API
        async function loadEmployeeData() {
            try {
                const response = await fetch('/api/dashboard-data');
                const data = await response.json();

                if (data.success) {
                    updateSummary(data);
                    renderEmployeeList(data.employees);
                }
            } catch (error) {
                console.error('Failed to load employee data:', error);
                document.getElementById('employee-list').innerHTML = `
                    <div class="text-center py-12 text-critical">
                        <span class="material-symbols-outlined text-4xl mb-2">error</span>
                        <p>Failed to load employee data</p>
                    </div>
                `;
            }
        }

        function updateSummary(data) {
            const employees = data.employees || [];
            const summary = data.risk_summary || {};

            document.getElementById('total-employees').textContent = summary.total || employees.length || 0;
            document.getElementById('survey-completed').textContent = employees.length || 0;
            document.getElementById('survey-total').textContent = summary.total || employees.length || 0;
            document.getElementById('attention-count').textContent = (summary.critical || 0) + (summary.warning || 0);

            // Calculate average score
            if (employees.length > 0) {
                const avgScore = employees.reduce((sum, emp) => sum + (emp.pillars?.overall || 0), 0) / employees.length;
                document.getElementById('avg-score').textContent = avgScore.toFixed(1);
            } else {
                document.getElementById('avg-score').textContent = '0.0';
            }
        }

        function renderEmployeeList(employees) {
            const container = document.getElementById('employee-list');

            if (!employees || employees.length === 0) {
                container.innerHTML = `
                    <div class="text-center py-12 text-slate-500">
                        <span class="material-symbols-outlined text-4xl mb-2">person_off</span>
                        <p>No employee data available</p>
                    </div>
                `;
                return;
            }

            container.innerHTML = employees.map(emp => createEmployeeCard(emp)).join('');
        }

        function createEmployeeCard(emp) {
            const initials = emp.name ? emp.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
            const status = emp.pattern?.type || 'B';

            const statusConfig = {
                'A': { color: 'bg-optimal', text: 'text-optimal', label: 'Optimal', badge: 'bg-primary text-white' },
                'B': { color: 'bg-stable', text: 'text-stable', label: 'Stable', badge: 'bg-blue-500 text-white' },
                'C': { color: 'bg-warning', text: 'text-warning', label: 'Warning', badge: 'bg-orange-500 text-white' },
                'D': { color: 'bg-critical', text: 'text-critical', label: 'Critical', badge: 'bg-red-500 text-white' }
            };

            const config = statusConfig[status] || statusConfig['B'];
            const pillars = emp.pillars || { E: 0, R: 0, K: 0, overall: 0 };

            return `
                <details class="group bg-surface-light dark:bg-surface-dark rounded-xl border border-slate-200 dark:border-slate-800 shadow-soft overflow-hidden transition-all duration-300">
                    <summary class="flex items-center justify-between p-5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <div class="flex items-center gap-6 flex-1">
                            <div class="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold">${initials}</div>
                            <div class="w-48">
                                <h3 class="text-sm font-bold text-slate-900 dark:text-white">${emp.name || 'Unknown'}</h3>
                                <p class="text-xs text-slate-500">${emp.role || 'Employee'}</p>
                            </div>
                            <div class="hidden md:block w-40">
                                <div class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 text-xs font-medium">
                                    <span class="material-symbols-outlined text-sm text-slate-400">location_on</span>
                                    ${emp.site || 'Unknown Location'}
                                </div>
                            </div>
                            <div class="hidden lg:flex items-center gap-1">
                                ${generateStarRating(pillars.overall)}
                                <span class="text-xs font-bold text-slate-700 dark:text-slate-300 ml-2">${(pillars.overall / 20).toFixed(1)}</span>
                            </div>
                        </div>
                        <div class="flex items-center gap-6">
                            <div class="flex flex-col items-end">
                                <span class="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Wellness</span>
                                <div class="flex items-center gap-1.5">
                                    <span class="w-2.5 h-2.5 rounded-full ${config.color} ${status === 'D' ? 'animate-pulse' : ''}"></span>
                                    <span class="text-xs font-bold ${config.text}">${config.label}</span>
                                </div>
                            </div>
                            <div class="flex flex-col items-center">
                                <div class="w-8 h-8 rounded-lg ${config.badge} flex items-center justify-center font-bold text-sm shadow-md">
                                    ${status}
                                </div>
                            </div>
                            <span class="material-symbols-outlined text-slate-400 transform group-open:rotate-180 transition-transform">expand_more</span>
                        </div>
                    </summary>
                    <div class="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20">
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <!-- Energi -->
                            <div class="flex flex-col items-center">
                                <h4 class="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <span class="material-symbols-outlined text-primary text-lg">bolt</span> Energi (E)
                                </h4>
                                <div class="w-32 h-32 relative">
                                    <svg class="circular-chart text-primary w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#2563EB" stroke-dasharray="${pillars.E}, 100"></path>
                                        <text class="percentage text-2xl" x="18" y="20.35">${Math.round(pillars.E)}%</text>
                                    </svg>
                                </div>
                                <p class="text-xs text-slate-500 mt-2 text-center max-w-[200px]">Energy level based on survey responses.</p>
                            </div>

                            <!-- Resiliensi -->
                            <div class="flex flex-col items-center">
                                <h4 class="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <span class="material-symbols-outlined text-purple-600 text-lg">psychology</span> Resiliensi (R)
                                </h4>
                                <div class="w-32 h-32 relative">
                                    <svg class="circular-chart text-purple-600 w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#9333EA" stroke-dasharray="${pillars.R}, 100"></path>
                                        <text class="percentage text-2xl" x="18" y="20.35">${Math.round(pillars.R)}%</text>
                                    </svg>
                                </div>
                                <p class="text-xs text-slate-500 mt-2 text-center max-w-[200px]">Resilience level based on survey responses.</p>
                            </div>

                            <!-- Kepuasan -->
                            <div class="flex flex-col items-center">
                                <h4 class="text-sm font-bold text-slate-700 dark:text-slate-300 mb-4 flex items-center gap-2">
                                    <span class="material-symbols-outlined text-accent text-lg">sentiment_satisfied_alt</span> Kepuasan (K)
                                </h4>
                                <div class="w-32 h-32 relative">
                                    <svg class="circular-chart text-accent w-full h-full" viewBox="0 0 36 36">
                                        <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"></path>
                                        <path class="circle" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" stroke="#2ECC71" stroke-dasharray="${pillars.K}, 100"></path>
                                        <text class="percentage text-2xl" x="18" y="20.35">${Math.round(pillars.K)}%</text>
                                    </svg>
                                </div>
                                <p class="text-xs text-slate-500 mt-2 text-center max-w-[200px]">Satisfaction level based on survey responses.</p>
                            </div>
                        </div>
                        <div class="flex justify-end mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
                            <a href="/api/employee/${emp.id}" class="text-sm font-semibold text-primary hover:text-primary-dark transition-colors flex items-center gap-1">
                                View Full Profile <span class="material-symbols-outlined text-lg">arrow_forward</span>
                            </a>
                        </div>
                    </div>
                </details>
            `;
        }

        function generateStarRating(score) {
            const rating = Math.round(score / 20);
            let stars = '';
            for (let i = 1; i <= 5; i++) {
                if (i <= rating) {
                    stars += '<span class="material-symbols-outlined text-warning text-sm">star</span>';
                } else {
                    stars += '<span class="material-symbols-outlined text-slate-300 text-sm">star</span>';
                }
            }
            return stars;
        }

        function loadMoreEmployees() {
            alert('Load more feature - To be implemented for MVP');
        }

        // Initial load
        loadEmployeeData();

        // Refresh every 60 seconds
        setInterval(loadEmployeeData, 60000);
