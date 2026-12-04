document.addEventListener("DOMContentLoaded", () => {
    console.log("Le DOM est entièrement chargé.");


    const scroller = document.querySelector('.scroller')

    const flecheLeft = document.querySelector('.fleche-gauche')
    const flecheRight = document.querySelector('.fleche-droite')

    let position = 0
    let verrou = 0
    let start


    afficheImage()

    scroller.addEventListener('pointerdown', (e) => {
        scroller.setPointerCapture(e.pointerId);
        console.log(`le départ est ${e.clientX}`)
        console.log(scroller.style.justifyContent)
        start = e.clientX

    });

    scroller.addEventListener('pointermove', (e) => {
        if (!scroller.hasPointerCapture(e.pointerId)) return;



        if (verrou == 0) {
            console.log('position', position)
            console.log('verrou', verrou)
            const delta = e.clientX - start;
            console.log(delta)

            if (position == 0) {
                if (delta > 0) {
                    scroller.style.justifyContent = 'center'
                    position = 1
                }
            }

            else {
                if (position == 1) {
                    if (delta > 0) {
                        scroller.style.justifyContent = 'flex-end';
                        position = 2
                    } else {
                        scroller.style.justifyContent = "flex-start";
                        position = 0
                    }
                }

                else {
                    if (delta > 0) {
                        scroller.style.justifyContent = 'flex-end';
                        position = 2
                    } else {
                        scroller.style.justifyContent = "center";
                        position = 1
                    }
                }
            }
            start = e.clientX
            setTimeout(function () {
                verrou = 0
            }, 500)
            verrou = 1
        }
        afficheImage()
    });

    flecheLeft.addEventListener('click', () => {
        if (position == 1) {
            scroller.style.justifyContent = 'flex-start'
            position = 0
        }

        if (position == 2) {
            scroller.style.justifyContent = 'center'
            position = 1
        }
        afficheImage()
    })

    flecheRight.addEventListener('click', () => {
        if (position == 0) {
            scroller.style.justifyContent = 'center'
            position = 1
        }
        else {
            scroller.style.justifyContent = 'flex-end'
            position = 2
        }
        afficheImage()
    })

    function afficheImage() {
        console.log(position)
        document.querySelectorAll('.wii').forEach(function cache(img) {
            img.style.display = 'none';
        });
        const image = document.getElementById('e' + position)
        image.style.display = "flex"
    }


    let btnDescription = document.querySelector('.help')
    let texteWii = document.querySelector('.texte-wii')
    
    let overlay = document.querySelector('.overlay')

    btnDescription.addEventListener('click', function(){
        texteWii.style.display = "flex"
        overlay.style.display = "flex"
    })

    let close = document.querySelector('.close')

    overlay.addEventListener('click', ()=>{
        texteWii.style.display = "none"
        overlay.style.display = "none"
    })

    

});