document.addEventListener('DOMContentLoaded', () => {
    const channelListBody = document.getElementById('channel-list-body');
    const addChannelButton = document.getElementById('add-channel');
    const saveProjectButton = document.getElementById('save-project');
    const exportPdfButton = document.getElementById('export-pdf');
    const stagePlan = document.getElementById('stage-plan');
    const stageElements = document.getElementById('stage-elements');

    let channels = [];
    let stageItems = [];

    const renderChannelList = () => {
        channelListBody.innerHTML = '';
        channels.forEach((channel, index) => {
            const row = document.createElement('tr');
            row.className = 'border-b border-gray-200 dark:border-gray-800';
            row.innerHTML = `
                <td class="px-4 py-3 font-medium text-gray-900 dark:text-white">${index + 1}</td>
                <td class="px-4 py-3"><input type="text" value="${channel.instrument}" class="bg-transparent border-none w-full focus:ring-0" data-field="instrument"></td>
                <td class="px-4 py-3"><input type="text" value="${channel.mic}" class="bg-transparent border-none w-full focus:ring-0" data-field="mic"></td>
                <td class="px-4 py-3"><input type="text" value="${channel.stand}" class="bg-transparent border-none w-full focus:ring-0" data-field="stand"></td>
                <td class="px-4 py-3"><input type="text" value="${channel.notes}" class="bg-transparent border-none w-full focus:ring-0" data-field="notes"></td>
                <td class="px-4 py-3">
                    <button class="remove-channel text-red-500 hover:text-red-700">
                        <span class="material-symbols-outlined">delete</span>
                    </button>
                </td>
            `;
            row.querySelector('.remove-channel').addEventListener('click', () => removeChannel(index));
            row.querySelectorAll('input').forEach(input => {
                input.addEventListener('change', (e) => updateChannel(index, e.target.dataset.field, e.target.value));
            });
            channelListBody.appendChild(row);
        });
    };

    const addChannel = () => {
        channels.push({ instrument: '', mic: '', stand: '', notes: '' });
        renderChannelList();
        const newRow = channelListBody.querySelector('tr:last-child');
        if (newRow) {
            newRow.querySelector('input[data-field="instrument"]').focus();
        }
    };

    const removeChannel = (index) => {
        channels.splice(index, 1);
        renderChannelList();
    };

    const updateChannel = (index, field, value) => {
        channels[index][field] = value;
    };

    const saveProject = () => {
        const projectData = {
            projectName: document.getElementById('project-name').value,
            bandName: document.getElementById('band-name').value,
            eventDate: document.getElementById('event-date').value,
            venueName: document.getElementById('venue-name').value,
            channels: channels,
            stageItems: stageItems,
        };
        localStorage.setItem('currentProject', JSON.stringify(projectData));
        showToast('Progetto salvato con successo!');
    };

    const loadProject = () => {
        const projectData = JSON.parse(localStorage.getItem('currentProject'));
        if (projectData) {
            document.getElementById('project-name').value = projectData.projectName || '';
            document.getElementById('band-name').value = projectData.bandName || '';
            document.getElementById('event-date').value = projectData.eventDate || '';
            document.getElementById('venue-name').value = projectData.venueName || '';
            channels = projectData.channels || [];
            stageItems = projectData.stageItems || [];
            renderChannelList();
            renderStagePlan();
        }
    };

    const renderStagePlan = () => {
        stagePlan.innerHTML = ''; // Clear previous items
        stageItems.forEach(item => {
            const el = document.createElement('div');
            el.id = item.id;
            el.className = 'absolute flex flex-col items-center gap-1 p-2 rounded-lg bg-white dark:bg-card-dark shadow-lg cursor-move';
            el.style.left = `${item.x}px`;
            el.style.top = `${item.y}px`;
            el.dataset.type = item.type;
            el.innerHTML = `
                <span class="material-symbols-outlined text-3xl">${getIconForType(item.type)}</span>
                <span class="text-xs">${item.type}</span>
            `;
            makeDraggable(el);
            stagePlan.appendChild(el);
        });
    };

    const getIconForType = (type) => {
        switch (type) {
            case 'drum': return 'drums';
            case 'amp': return 'speaker';
            case 'monitor': return 'monitor';
            default: return 'help';
        }
    };

    const makeDraggable = (element) => {
        let offsetX, offsetY, isDragging = false;

        element.addEventListener('mousedown', (e) => {
            isDragging = true;
            offsetX = e.clientX - element.offsetLeft;
            offsetY = e.clientY - element.offsetTop;
            element.style.zIndex = 1000;
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            let newX = e.clientX - offsetX;
            let newY = e.clientY - offsetY;

            // Boundary checks
            const stageRect = stagePlan.getBoundingClientRect();
            const elRect = element.getBoundingClientRect();

            newX = Math.max(0, Math.min(newX, stageRect.width - elRect.width));
            newY = Math.max(0, Math.min(newY, stageRect.height - elRect.height));

            element.style.left = `${newX}px`;
            element.style.top = `${newY}px`;
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                element.style.zIndex = 1;
                const type = element.dataset.type;
                const existingItem = stageItems.find(item => item.id === element.id);
                if (existingItem) {
                    existingItem.x = parseInt(element.style.left);
                    existingItem.y = parseInt(element.style.top);
                }
            }
        });
    };


    // Drag and Drop for Stage Plan
    stageElements.querySelectorAll('[draggable="true"]').forEach(el => {
        el.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', e.target.dataset.type);
        });
    });

    stagePlan.addEventListener('dragover', (e) => {
        e.preventDefault();
        stagePlan.classList.add('drag-over');
    });

    stagePlan.addEventListener('dragleave', () => {
        stagePlan.classList.remove('drag-over');
    });

    stagePlan.addEventListener('drop', (e) => {
        e.preventDefault();
        stagePlan.classList.remove('drag-over');
        const type = e.dataTransfer.getData('text/plain');
        const stageRect = stagePlan.getBoundingClientRect();
        const x = e.clientX - stageRect.left;
        const y = e.clientY - stageRect.top;

        const newItem = {
            id: `item-${Date.now()}`,
            type,
            x: x - 30, // Adjust for element size
            y: y - 30,
        };
        stageItems.push(newItem);
        renderStagePlan();
    });

    const showToast = (message) => {
        const toast = document.createElement('div');
        toast.className = 'fixed bottom-5 right-5 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg animate-bounce';
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.remove();
        }, 3000);
    };

    const exportPDF = () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        const projectName = document.getElementById('project-name').value;
        const bandName = document.getElementById('band-name').value;
        const eventDate = document.getElementById('event-date').value;
        const venueName = document.getElementById('venue-name').value;

        // Titolo
        doc.setFontSize(22);
        doc.text(projectName, 20, 20);
        doc.setFontSize(16);
        doc.text(bandName, 20, 30);
        doc.setFontSize(12);
        doc.text(`${venueName} - ${eventDate}`, 20, 40);

        // Channel List
        doc.setFontSize(16);
        doc.text("Channel List", 20, 60);
        const tableColumn = ["#", "Strumento", "Microfono / D.I.", "Asta", "Note"];
        const tableRows = [];
        channels.forEach((channel, index) => {
            const channelData = [
                index + 1,
                channel.instrument,
                channel.mic,
                channel.stand,
                channel.notes
            ];
            tableRows.push(channelData);
        });
        doc.autoTable(tableColumn, tableRows, { startY: 65 });

        // Stage Plan
        doc.addPage();
        doc.setFontSize(16);
        doc.text("Stage Plan", 20, 20);

        html2canvas(stagePlan, { backgroundColor: "#ffffff" }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            doc.addImage(imgData, 'PNG', 20, 30, 170, 100);
            doc.save(`${projectName.replace(' ', '_')}_StagePlan.pdf`);
        });
    };

    // Event Listeners
    addChannelButton.addEventListener('click', addChannel);
    saveProjectButton.addEventListener('click', saveProject);
    exportPdfButton.addEventListener('click', exportPDF);

    // Initial Load
    loadProject();
});
