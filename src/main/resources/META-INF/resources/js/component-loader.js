window.loadComponents = async function() {
    const includes = document.querySelectorAll('[data-include]');
    for (let el of includes) {
        try {
            const resp = await fetch(el.getAttribute('data-include') + '?v=' + new Date().getTime());
            if (resp.ok) {
                el.innerHTML = await resp.text();
            }
        } catch (e) { console.error('Error', e); }
    }
};
