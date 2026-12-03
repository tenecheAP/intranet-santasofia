import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { slidersData } from '../../data/slidersData';
import './NewsCarousel.css';

const AUTOPLAY_MS = 6000;   // tiempo que cada slide permanece visible
const SWIPE_THRESHOLD = 45; // px mínimos para considerar un swipe

function NewsCarousel() {
    const [slides, setSlides] = useState([]);
    // index recorre el "track" que incluye clones: [lastClone, ...slides, firstClone]
    const [index, setIndex] = useState(1);
    const [withTransition, setWithTransition] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const [resetToken, setResetToken] = useState(0); // reinicia el autoplay tras interacción
    const navigate = useNavigate();

    const n = slides.length;
    const animatingRef = useRef(false);
    const touchStartX = useRef(null);

    // --- Carga de slides desde el backend editable (/slider), con fallback a datos estáticos ---
    useEffect(() => {
        let mounted = true;
        const base = process.env.REACT_APP_API_URL || '';

        const applySlides = (list) => {
            if (!mounted) return;
            setSlides(list);
            setIndex(list.length > 1 ? 1 : 0);
        };

        fetch(`${base}/slider`)
            .then((r) => (r.ok ? r.json() : []))
            .then((data) => {
                const active = Array.isArray(data) ? data.filter((s) => s.activo) : [];
                applySlides(active.length ? active : slidersData.filter((s) => s.activo));
            })
            .catch(() => applySlides(slidersData.filter((s) => s.activo)));

        return () => { mounted = false; };
    }, []);

    // Track con clones para loop infinito (solo si hay más de 1 slide)
    const track = useMemo(() => {
        if (n <= 1) return slides;
        return [slides[n - 1], ...slides, slides[0]];
    }, [slides, n]);

    // Índice "real" (0..n-1) para indicadores / progreso
    const realIndex = n > 0 ? ((index - 1) % n + n) % n : 0;

    // Normaliza tras llegar a un clon y vuelve a habilitar la transición
    const handleTransitionEnd = (e) => {
        if (e.target !== e.currentTarget) return;
        animatingRef.current = false;
        if (n <= 1) return;
        if (index === n + 1) {
            setWithTransition(false);
            setIndex(1);
        } else if (index === 0) {
            setWithTransition(false);
            setIndex(n);
        }
    };

    // Al deshabilitar la transición (salto invisible), la reactivamos en el siguiente frame
    useEffect(() => {
        if (withTransition) return;
        let raf1, raf2;
        raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => setWithTransition(true));
        });
        return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
    }, [withTransition]);

    const restartAutoplay = useCallback(() => setResetToken((t) => t + 1), []);

    const goNext = useCallback(() => {
        if (n <= 1 || animatingRef.current) return;
        animatingRef.current = true;
        setWithTransition(true);
        setIndex((i) => Math.min(i + 1, n + 1));
    }, [n]);

    const goPrev = useCallback(() => {
        if (n <= 1 || animatingRef.current) return;
        animatingRef.current = true;
        setWithTransition(true);
        setIndex((i) => Math.max(i - 1, 0));
    }, [n]);

    const goTo = useCallback((target) => {
        if (n <= 1) return;
        const nextIndex = target + 1;
        if (nextIndex === index) return;
        animatingRef.current = true;
        setWithTransition(true);
        setIndex(nextIndex);
    }, [n, index]);

    // Autoplay: se reinicia al interactuar, se pausa al hover o pestaña oculta
    useEffect(() => {
        if (n <= 1 || isPaused) return;
        const id = setInterval(goNext, AUTOPLAY_MS);
        return () => clearInterval(id);
    }, [n, isPaused, goNext, resetToken]);

    // Pausa cuando la pestaña no está visible
    useEffect(() => {
        const onVisibility = () => setIsPaused(document.hidden);
        document.addEventListener('visibilitychange', onVisibility);
        return () => document.removeEventListener('visibilitychange', onVisibility);
    }, []);

    const handleSlideClick = (slide) => {
        if (slide.es_interno) {
            navigate(`/anuncio/${slide.id}`);
        } else if (slide.link && slide.link !== '#') {
            window.open(slide.link, '_blank', 'noopener');
        }
    };

    const navigateNext = (e) => {
        e && e.stopPropagation();
        restartAutoplay();
        goNext();
    };

    const navigatePrev = (e) => {
        e && e.stopPropagation();
        restartAutoplay();
        goPrev();
    };

    const handleDot = (e, target) => {
        e.stopPropagation();
        restartAutoplay();
        goTo(target);
    };

    // Swipe táctil
    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        setIsPaused(true);
    };
    const handleTouchEnd = (e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > SWIPE_THRESHOLD) {
            restartAutoplay();
            delta < 0 ? goNext() : goPrev();
        }
        setIsPaused(false);
    };

    // Teclado
    const handleKeyDown = (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); restartAutoplay(); goNext(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); restartAutoplay(); goPrev(); }
    };

    if (n === 0) return null;

    return (
        <div
            className="news-carousel"
            role="region"
            aria-roledescription="carrusel"
            aria-label="Anuncios destacados"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
        >
            <div
                className={`carousel-inner${withTransition ? '' : ' no-transition'}`}
                style={{ transform: `translateX(-${index * 100}%)` }}
                onTransitionEnd={handleTransitionEnd}
            >
                {track.map((slide, pos) => {
                    const isClone = n > 1 && (pos === 0 || pos === n + 1);
                    const clickable = slide.es_interno || (slide.link && slide.link !== '#');
                    const imgSrc = slide.imagen_url && (slide.imagen_url.startsWith('http') || slide.imagen_url.startsWith('/'))
                        ? slide.imagen_url
                        : `${process.env.REACT_APP_API_URL || ''}${slide.imagen_url}`;
                    return (
                        <div
                            className={`carousel-item${clickable ? ' clickable' : ''}`}
                            key={`${slide.id}-${pos}`}
                            onClick={() => handleSlideClick(slide)}
                            aria-hidden={isClone ? 'true' : undefined}
                        >
                            <img src={imgSrc} alt={slide.titulo} className="carousel-image" draggable={false} />
                            <div className="carousel-caption">
                                {slide.titulo && <h3>{slide.titulo}</h3>}
                                {slide.resumen && <p>{slide.resumen}</p>}
                                {clickable && <span className="carousel-cta">Ver más →</span>}
                            </div>
                        </div>
                    );
                })}
            </div>

            {n > 1 && (
                <>
                    <button className="carousel-control prev" onClick={navigatePrev} aria-label="Anterior">&#10094;</button>
                    <button className="carousel-control next" onClick={navigateNext} aria-label="Siguiente">&#10095;</button>

                    <div className="carousel-indicators">
                        {slides.map((_, i) => (
                            <button
                                key={i}
                                className={`indicator${realIndex === i ? ' active' : ''}`}
                                onClick={(e) => handleDot(e, i)}
                                aria-label={`Ir a la diapositiva ${i + 1}`}
                                aria-current={realIndex === i ? 'true' : undefined}
                            />
                        ))}
                    </div>

                    <div className="carousel-progress" aria-hidden="true">
                        <span
                            key={`${realIndex}-${resetToken}`}
                            className="carousel-progress-bar"
                            style={{
                                animationDuration: `${AUTOPLAY_MS}ms`,
                                animationPlayState: isPaused ? 'paused' : 'running'
                            }}
                        />
                    </div>
                </>
            )}
        </div>
    );
}

export default NewsCarousel;