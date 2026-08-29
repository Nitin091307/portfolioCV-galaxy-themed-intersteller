/**
 * Portfolio Interaction Controller
 * Handles scroll activations, mobile menu drawer, stats counting up, tactile grids, and form triggers.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. SELECT DOM NODES
    const navbar = document.getElementById('navbar');
    const hamburger = document.getElementById('hamburger');
    const mobileNav = document.getElementById('mobileNav');
    const contactForm = document.getElementById('transmission-form');
    const statsCards = document.querySelectorAll('.stat-card');
    
    // Preview animations references
    const tactileDots = document.querySelectorAll('.preview-tactile-matrix .preview-dot');

    // 2. NAVBAR SCROLL EFFECT
    window.addEventListener('scroll', () => {
        if (window.scrollY > 40) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // 3. HAMBURGER MENU DRAWER CONTROLLER
    if (hamburger && mobileNav) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            mobileNav.classList.toggle('open');
        });
    }

    // Helper: close mobile drawer
    window.closeMobileNav = function() {
        if (hamburger && mobileNav) {
            hamburger.classList.remove('active');
            mobileNav.classList.remove('open');
        }
    };

    // Close mobile nav when clicking any link inside it
    const mobileNavLinks = document.querySelectorAll('.mobile-nav a');
    mobileNavLinks.forEach(link => {
        link.addEventListener('click', () => closeMobileNav());
    });

    // 4. STATS ANIMATION (Counting up when entering viewport)
    let statsAnimated = false;
    const statsObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !statsAnimated) {
                animateStats();
                statsAnimated = true;
            }
        });
    }, { threshold: 0.5 });

    statsCards.forEach(card => statsObserver.observe(card));

    function animateStats() {
        statsCards.forEach(card => {
            const numberEl = card.querySelector('.number');
            const targetVal = parseFloat(card.getAttribute('data-val'));
            if (!numberEl || isNaN(targetVal)) return;

            let startVal = 0;
            const duration = 600; // Faster duration (0.6 seconds)
            const steps = 25; // Snappier steps count
            const stepTime = duration / steps;
            const increment = targetVal / steps;

            let currentStep = 0;
            const timer = setInterval(() => {
                currentStep++;
                startVal += increment;

                if (currentStep >= steps) {
                    clearInterval(timer);
                    // Print clean final formats
                    if (targetVal === 8.38) {
                        numberEl.textContent = "8.38";
                    } else if (card.querySelector('.label')?.textContent.includes('CodeXtreme')) {
                        numberEl.textContent = "Top 30";
                    } else {
                        numberEl.textContent = `${Math.round(targetVal)}+`;
                    }
                } else {
                    if (targetVal === 8.38) {
                        numberEl.textContent = startVal.toFixed(2);
                    } else if (card.querySelector('.label')?.textContent.includes('CodeXtreme')) {
                        numberEl.textContent = `Top ${Math.round(30 + (100 - startVal * 2.33))}`;
                    } else {
                        numberEl.textContent = Math.round(startVal);
                    }
                }
            }, stepTime);
        });
    }

    // 5. CONTACT FORM MAILTO REDIRECTION
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('form-name').value;
            const email = document.getElementById('form-email').value;
            const message = document.getElementById('form-message').value;

            // Trigger client mailto dispatch
            window.location.href = `mailto:nitindubey24262426@gmail.com?subject=Portfolio Contact from ${name}&body=${encodeURIComponent(message)}%0A%0AReply to: ${encodeURIComponent(email)}`;
            
            // Output confirmation alert
            alert("Uplink signal dispatched! Opening your default mail client.");
            contactForm.reset();
        });
    }

    // 6. DYNAMIC PREVIEW SCHEMATICS
    // Periodically shift the glowing pressure mapping dots in the E-Skin preview card
    setInterval(() => {
        tactileDots.forEach(dot => {
            // 20% chance to cycle pressure state
            if (Math.random() < 0.2) {
                dot.className = 'preview-dot'; // Clear
                
                const roll = Math.random();
                if (roll > 0.8) {
                    dot.classList.add('p-red');
                } else if (roll > 0.5) {
                    dot.classList.add('p-gold');
                } else if (roll > 0.3) {
                    dot.classList.add('p-yellow');
                }
            }
        });
    }, 750);

    // 7. SMOOTH ANCHOR LINK INTERPOLATION
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const targetAttr = this.getAttribute('href');
            if (targetAttr === '#') return;
            
            e.preventDefault();
            const targetSection = document.querySelector(targetAttr);
            if (targetSection) {
                targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    // 8. 3D PARALLAX MOUSE-TILT EFFECT FOR PROFILE PICTURE
    const aboutImage = document.querySelector('.about-image');
    if (aboutImage) {
        const avatar = aboutImage.querySelector('.profile-wrapper');
        const ring = aboutImage.querySelector('.ring');
        
        aboutImage.addEventListener('mousemove', (e) => {
            const rect = aboutImage.getBoundingClientRect();
            const x = e.clientX - rect.left - rect.width / 2;
            const y = e.clientY - rect.top - rect.height / 2;
            
            // Limit max angles to keep it realistic & clean
            const tiltX = (y / (rect.height / 2)) * -14; 
            const tiltY = (x / (rect.width / 2)) * 14;
            
            avatar.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(1.04)`;
            if (ring) {
                ring.style.transform = `rotateX(${tiltX * 0.4}deg) rotateY(${tiltY * 0.4}deg) translateZ(15px)`;
            }
        });
        
        aboutImage.addEventListener('mouseleave', () => {
            avatar.style.transform = 'rotateX(0deg) rotateY(0deg) scale(1)';
            if (ring) {
                ring.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
            }
        });
    }
});
