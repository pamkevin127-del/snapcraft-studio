const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const imageInput = document.getElementById('imageInput');
const downloadBtn = document.getElementById('downloadBtn');
const resetBtn = document.getElementById('resetBtn');
const canvasWrapper = document.getElementById('canvasWrapper');
const placeholder = document.getElementById('placeholder');

let originalImage = null;
let currentImage = null;
let isDrawing = false;
let currentTool = null;
let rotation = 0;
let flipH = 1;
let flipV = 1;

const adjustments = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    filter: 'none'
};

imageInput.addEventListener('change', handleImageUpload);
downloadBtn.addEventListener('click', downloadImage);
resetBtn.addEventListener('click', resetToOriginal);

function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            originalImage = img;
            currentImage = img;
            
            canvas.width = img.width;
            canvas.height = img.height;
            
            placeholder.classList.add('hidden');
            canvasWrapper.classList.remove('hidden');
            downloadBtn.disabled = false;
            resetBtn.disabled = false;
            
            applyAllEffects();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function applyAllEffects() {
    if (!currentImage) return;
    
    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(rotation * Math.PI / 180);
    ctx.scale(flipH, flipV);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
    
    ctx.filter = buildFilterString();
    ctx.drawImage(currentImage, 0, 0, canvas.width, canvas.height);
    ctx.restore();
}

function buildFilterString() {
    let filters = [];
    
    filters.push(`brightness(${adjustments.brightness}%)`);
    filters.push(`contrast(${adjustments.contrast}%)`);
    filters.push(`saturate(${adjustments.saturation}%)`);
    filters.push(`hue-rotate(${adjustments.hue}deg)`);
    
    switch(adjustments.filter) {
        case 'grayscale':
            filters.push('grayscale(100%)');
            break;
        case 'sepia':
            filters.push('sepia(100%)');
            break;
        case 'invert':
            filters.push('invert(100%)');
            break;
        case 'vintage':
            filters.push('sepia(50%) contrast(110%) brightness(110%)');
            break;
        case 'cool':
            filters.push('hue-rotate(180deg) saturate(120%)');
            break;
        case 'warm':
            filters.push('sepia(30%) saturate(130%)');
            break;
        case 'blur':
            filters.push('blur(3px)');
            break;
    }
    
    return filters.join(' ');
}

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        adjustments.filter = e.target.dataset.filter;
        applyAllEffects();
    });
});

['brightness', 'contrast', 'saturation', 'hue'].forEach(prop => {
    const slider = document.getElementById(prop);
    const valueDisplay = document.getElementById(`${prop}Value`);
    
    slider.addEventListener('input', (e) => {
        adjustments[prop] = parseInt(e.target.value);
        valueDisplay.textContent = e.target.value;
        applyAllEffects();
    });
});

const penTool = document.getElementById('penTool');
const eraserTool = document.getElementById('eraserTool');
const textTool = document.getElementById('textTool');
const brushSize = document.getElementById('brushSize');
const brushColor = document.getElementById('brushColor');

penTool.addEventListener('click', () => {
    activateTool('pen', penTool);
});

eraserTool.addEventListener('click', () => {
    activateTool('eraser', eraserTool);
});

textTool.addEventListener('click', () => {
    activateTool('text', textTool);
});

function activateTool(tool, btn) {
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    
    if (currentTool === tool) {
        currentTool = null;
        canvas.style.cursor = 'default';
    } else {
        currentTool = tool;
        btn.classList.add('active');
        canvas.style.cursor = tool === 'pen' || tool === 'eraser' ? 'crosshair' : 'text';
    }
}

canvas.addEventListener('mousedown', startDrawing);
canvas.addEventListener('mousemove', draw);
canvas.addEventListener('mouseup', stopDrawing);
canvas.addEventListener('mouseout', stopDrawing);
canvas.addEventListener('click', addText);

function startDrawing(e) {
    if (!currentTool || currentTool === 'text') return;
    isDrawing = true;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
}

function draw(e) {
    if (!isDrawing || !currentTool) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.lineWidth = brushSize.value;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    if (currentTool === 'pen') {
        ctx.strokeStyle = brushColor.value;
        ctx.globalCompositeOperation = 'source-over';
    } else if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
    }
    
    ctx.lineTo(x, y);
    ctx.stroke();
}

function stopDrawing() {
    if (!isDrawing) return;
    isDrawing = false;
    ctx.beginPath();
}

function addText(e) {
    if (currentTool !== 'text') return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const text = prompt('Enter text:');
    if (!text) return;
    
    ctx.font = `${brushSize.value * 4}px Arial`;
    ctx.fillStyle = brushColor.value;
    ctx.fillText(text, x, y);
}

document.getElementById('rotateLeft').addEventListener('click', () => {
    rotation -= 90;
    applyAllEffects();
});

document.getElementById('rotateRight').addEventListener('click', () => {
    rotation += 90;
    applyAllEffects();
});

document.getElementById('flipHorizontal').addEventListener('click', () => {
    flipH *= -1;
    applyAllEffects();
});

document.getElementById('flipVertical').addEventListener('click', () => {
    flipV *= -1;
    applyAllEffects();
});

function downloadImage() {
    const link = document.createElement('a');
    link.download = 'edited-photo.png';
    link.href = canvas.toDataURL();
    link.click();
}

function resetToOriginal() {
    if (!originalImage) return;
    
    adjustments.brightness = 100;
    adjustments.contrast = 100;
    adjustments.saturation = 100;
    adjustments.hue = 0;
    adjustments.filter = 'none';
    rotation = 0;
    flipH = 1;
    flipV = 1;
    
    document.getElementById('brightness').value = 100;
    document.getElementById('contrast').value = 100;
    document.getElementById('saturation').value = 100;
    document.getElementById('hue').value = 0;
    document.getElementById('brightnessValue').textContent = 100;
    document.getElementById('contrastValue').textContent = 100;
    document.getElementById('saturationValue').textContent = 100;
    document.getElementById('hueValue').textContent = 0;
    
    currentImage = originalImage;
    canvas.width = originalImage.width;
    canvas.height = originalImage.height;
    
    applyAllEffects();
}