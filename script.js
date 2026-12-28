$(document).ready(function() {
    // init var
    const FLIP_TIMER = 300
    let firstCard = null
    let matchedCount = 0
    let gameGeneration = 0
    let selectedIndex = -1
    const LIST_ICON = [
        '🤩', '👌', '💖', '😾',
        '🎨', '🍔', '🍙', '🌹',
        '🎃', '💨', '🔰', '🎦',
        '💬', '🚖', '🔥', '💧',
        '🎭', '🙏'
    ]
    let card_icon_list = [];
    let timer = {
        hour: 0,
        minute: 0,
        second: 0,
        draw_hour: '',
        draw_minute: '00:',
        draw_second: '00',
    }
    let interval_timer;
    let board_size = 4;

    function setIcon() {
        shuffle(LIST_ICON)
        card_icon_list = []
        let selected_icon = []

        LIST_ICON.map((icon, index) => {
            if(index < (board_size**2)/2) selected_icon.push(icon)
        })

        selected_icon.map((icon) => {
            card_icon_list.push(icon, icon)
        })
    
        shuffle(card_icon_list)
    }
    setIcon()

    function drawGrid(n) {
        const EL = `<div class="box">
            <div class="card"></div>
        </div>`

        let draw_el = '';

        for(let i = 0; i < n**2; i++) draw_el += EL
        
        $('#board').css('grid-template-rows', `repeat(${n}, 1fr)`)
        $('#board').css('grid-template-columns', `repeat(${n}, 1fr)`)

        $('#board').html(draw_el)
    }
    drawGrid(board_size)


    function clearCardTimers(card) {
        const timers = card.data('timers') || []
        timers.forEach((t) => clearTimeout(t))
        card.data('timers', [])
    }

    function addCardTimer(card, timerId) {
        const timers = card.data('timers') || []
        timers.push(timerId)
        card.data('timers', timers)
    }

    function flipOpen(card, indexCard, gen) {
        clearCardTimers(card)
        card.addClass('open')
        card.css('transform', 'rotateY(90deg)')

        const tOpen = setTimeout(() => {
            if (gen !== gameGeneration) return
            card.html(card_icon_list[indexCard])
            card.css('transform', 'rotateY(0deg)')
        }, FLIP_TIMER)
        addCardTimer(card, tOpen)
    }

    function scheduleFlipClose(card, delay, gen) {
        const tDelay = setTimeout(() => {
            if (gen !== gameGeneration || card.data('matched')) return
            card.css('transform', 'rotateY(90deg)')

            const tClose = setTimeout(() => {
                if (gen !== gameGeneration || card.data('matched')) return
                card.html('')
                card.css('transform', 'rotateY(0deg)')
                card.removeClass('open')
            }, FLIP_TIMER)
            addCardTimer(card, tClose)
        }, delay)
        addCardTimer(card, tDelay)
    }

    function renderSelection(show) {
        $('#board .box').removeClass('selected')
        if (show && selectedIndex >= 0) {
            $('#board .box').eq(selectedIndex).addClass('selected')
        }
    }

    function openCard(card) {
        if(!card.length || card.hasClass('open') || card.hasClass('match') || card.data('matched')) return
        if(!interval_timer) startTimer()

        const index_card = card.parent().index()
        const gen = gameGeneration

        flipOpen(card, index_card, gen)

        if(!firstCard) {
            firstCard = { card, index: index_card }
            return
        }

        const prev = firstCard
        firstCard = null

        if(card_icon_list[prev.index] === card_icon_list[index_card]) {
            prev.card.data('matched', true)
            card.data('matched', true)
            matchedCount += 2

            const isWin = matchedCount === board_size**2
            if(isWin) {
                clearInterval(interval_timer)
                interval_timer = undefined
            }

            const tMatch = setTimeout(() => {
                if (gen !== gameGeneration) return
                prev.card.addClass('match').removeClass('open')
                card.addClass('match').removeClass('open')

                if(isWin) {
                    toast.success('You win!')
                }
            }, FLIP_TIMER)
            addCardTimer(card, tMatch)
        } else {
            const closeDelay = FLIP_TIMER * 2
            scheduleFlipClose(prev.card, closeDelay, gen)
            scheduleFlipClose(card, closeDelay, gen)
        }
    }

    $(document).on('click', '.card:not(.open):not(.match)', function() {
        const card = $(this)
        selectedIndex = card.parent().index()
        renderSelection(false)
        openCard(card)
    })

    $(document).on('keydown', function(e) {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        if (document.activeElement === document.getElementById('level')) return

        const arrowCodes = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
        if (arrowCodes.includes(e.code)) {
            e.preventDefault()
            if (document.activeElement === document.getElementById('restart')) {
                document.activeElement.blur()
            }

            if (selectedIndex < 0) {
                selectedIndex = 0
            } else {
                let row = Math.floor(selectedIndex / board_size)
                let col = selectedIndex % board_size

                if (e.code === 'ArrowRight') col = (col + 1) % board_size
                if (e.code === 'ArrowLeft') col = (col - 1 + board_size) % board_size
                if (e.code === 'ArrowDown') row = (row + 1) % board_size
                if (e.code === 'ArrowUp') row = (row - 1 + board_size) % board_size

                selectedIndex = row * board_size + col
            }

            renderSelection(true)
            return
        }

        if (e.code === 'Space') {
            e.preventDefault()
            if (document.activeElement === document.getElementById('restart')) {
                document.activeElement.blur()
            }

            if (selectedIndex < 0) {
                selectedIndex = 0
                renderSelection(true)
            }

            const targetCard = $('#board .box').eq(selectedIndex).find('.card')
            openCard(targetCard)
        }
    })

    $(document).on('click', '#restart', function() {
        $(this).blur()
        gameGeneration++
        firstCard = null
        matchedCount = 0
        selectedIndex = -1
        board_size = parseInt($('#level').val())
        timer = {
            hour: 0,
            minute: 0,
            second: 0,
            draw_hour: '',
            draw_minute: '00:',
            draw_second: '00',
        }
        clearInterval(interval_timer)
        interval_timer = undefined
        $('#timer').html('00:00')
        setIcon()
        drawGrid(board_size)
    })

    function startTimer() {
        interval_timer = setInterval(() => {
            if(timer.second < 60-1) {
                timer.second++
                if(timer.second < 10) {
                    timer.draw_second = '0'+timer.second
                } else {
                    timer.draw_second = timer.second
                }
            } else {
                timer.second = 0;
                timer.draw_second = "00";

                if(timer.minute < 60-1) {
                    timer.minute++
                    if(timer.minute < 10) {
                        timer.draw_minute = '0'+timer.minute+':'
                    } else {
                        timer.draw_minute = timer.minute+':'
                    }
                } else {
                    timer.minute = 0;
                    timer.draw_minute = "00:"
                    timer.hour++
                    if(timer.hour === 0) {
                        timer.draw_hour = ''
                    } else if(timer.hour < 10) {
                        timer.draw_hour = '0'+timer.hour+':'
                    } else {
                        timer.draw_hour = timer.hour+':'
                    }
                }
            }

            $('#timer').html(timer.draw_hour+timer.draw_minute+timer.draw_second)

        }, 1000)
    }


    function shuffle(array) {
        let currentIndex = array.length,  randomIndex;

        // While there remain elements to shuffle.
        while (currentIndex > 0) {

          // Pick a remaining element.
        randomIndex = Math.floor(Math.random() * currentIndex);
        currentIndex--;
    
          // And swap it with the current element.
        [array[currentIndex], array[randomIndex]] = [
            array[randomIndex], array[currentIndex]];
        }
    
        return array;
    }
})