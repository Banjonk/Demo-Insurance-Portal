/**
 * LNY Digital Solution - Insurance Portal Engine (Demo Version)
 */

let termData = null;
let payLifeData = null;
let currentSlideIndex = 0;
let slideInterval = null;
let healthCiHeroRates = null;

// ข้อมูลสำหรับการค้นหาและดักจับความต้องการ (Search Intent - Demo Mode)
const searchDatabase = [
    { keywords: ['รถ', 'รถยนต์', 'เก๋ง', 'กระบะ', 'พ.ร.บ.', 'พรบ', 'ต่อภาษี', 'anc', 'gettgo'], target: 'popup-motor', label: '🚗 ประกันรถยนต์ & ต่อ พ.ร.บ. ออนไลน์' },
    { keywords: ['เดินทาง', 'เที่ยว', 'ต่างประเทศ', 'ตั๋ว', 'วีซ่า', 'เชงเก้น', 'msig travel', 'บิน'], target: 'popup-travel', label: '✈️ ประกันการเดินทางต่างประเทศ' },
    { keywords: ['บ้าน', 'อัคคีภัย', 'ไฟไหม้', 'น้ำท่วม', 'คอนโด', 'รีไฟแนนซ์', 'refinance', 'บ้านแทนรัก', 'lh bank'], target: 'popup-home', label: '🏠 ประกันอัคคีภัยบ้าน & สินเชื่อรีไฟแนนซ์' },
    { keywords: ['มะเร็ง', 'โรคร้าย', 'สุขภาพ', 'อุบัติเหตุ', 'pa', 'รักษา', 'วิริยะ', 'scb protect'], target: 'popup-health', label: '🩺 ประกันมะเร็ง & โรคร้ายแรง' },
    { keywords: ['aia', 'คำนวณเบี้ย', '20pay', 'term', 'ตลอดชีพ', 'ลดหย่อนภาษี', 'wp'], target: 'popup-aia-plans', label: '🏢 ระบบคำนวณเบี้ยประกันชีวิต' },
    { keywords: ['ตัวแทน', 'ปรึกษา', 'ติดต่อ', 'ชำระเงิน', 'qr'], target: 'popup-contact', label: '🛡️ ข้อมูลผู้ให้บริการ & ทดสอบช่องทางติดต่อ' },
    { keywords: ['ผัง', 'แบบประกัน', 'สารบัญ', 'สัญญาหลัก', 'สัญญาเพิ่มเติม'], target: 'popup-aia-catalog', label: '📑 ผังโครงสร้างแบบประกัน' }
];

document.addEventListener('DOMContentLoaded', () => {
    // 1. โหลดข้อมูลคำนวณเบี้ยประกัน
    Promise.all([
        fetch('data/aia-term-rates.json').then(r => r.json()).catch(() => fetch('aia-term-rates.json').then(r => r.json())),
        fetch('data/aia-paylife-rates.json').then(r => r.json()).catch(() => fetch('aia-paylife-rates.json').then(r => r.json()))
    ]).then(([termRes, payLifeRes]) => {
        termData = termRes;
        payLifeData = payLifeRes;
        initAiaCalculator();
    }).catch(err => {
        console.error("ไม่สามารถโหลดไฟล์อัตราเบี้ยได้:", err);
    });

    // 2. เริ่มการทำงานของ Slider วนลูป
    initHeroSlider();

    // 3. เริ่มการทำงานของระบบค้นหา 2-in-1
    initSmartSearch();

    // 4. ตรวจจับ URL Parameter (?open=xxx)
    const urlParams = new URLSearchParams(window.location.search);
    const target = urlParams.get('open');
    if (target) {
        const popupMap = {
            'motor': 'popup-motor',
            'travel': 'popup-travel',
            'home': 'popup-home',
            'health': 'popup-health',
            'contact': 'popup-contact',
            'aia': 'popup-aia-plans'
        };
        if (popupMap[target]) openPopup(popupMap[target]);
    }
});

/* ========================================================
   1. ระบบ SLIDER วนลูปอัตโนมัติ (Hero Carousel)
   ======================================================== */
function initHeroSlider() {
    startSlideAutoPlay();

    const sliderStage = document.querySelector('.slider-stage-75');
    if (sliderStage) {
        sliderStage.addEventListener('mouseenter', () => clearInterval(slideInterval));
        sliderStage.addEventListener('mouseleave', () => startSlideAutoPlay());
    }
}

function showSlide(index) {
    const slides = document.querySelectorAll('.slide-card');
    const dots = document.querySelectorAll('.dot');
    if (slides.length === 0) return;

    if (index >= slides.length) currentSlideIndex = 0;
    else if (index < 0) currentSlideIndex = slides.length - 1;
    else currentSlideIndex = index;

    slides.forEach((slide, i) => {
        slide.classList.toggle('active', i === currentSlideIndex);
    });

    dots.forEach((dot, i) => {
        dot.classList.toggle('active', i === currentSlideIndex);
    });
}

function nextSlide() {
    showSlide(currentSlideIndex + 1);
}

function prevSlide() {
    showSlide(currentSlideIndex - 1);
}

function goToSlide(index) {
    showSlide(index);
}

function startSlideAutoPlay() {
    clearInterval(slideInterval);
    slideInterval = setInterval(() => {
        nextSlide();
    }, 4500);
}

/* ========================================================
   2. ระบบค้นหาอัจฉริยะ (Smart Search Capsule)
   ======================================================== */
function initSmartSearch() {
    const searchInput = document.getElementById('main-search-input');
    const suggestBox = document.getElementById('search-suggest-box');
    const clearBtn = document.getElementById('search-clear-btn');

    if (!searchInput) return;

    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim().toLowerCase();
        if (query.length > 0) {
            clearBtn.style.display = 'block';
            const matches = searchDatabase.filter(item => 
                item.keywords.some(k => k.includes(query)) || item.label.toLowerCase().includes(query)
            );
            renderSuggestions(matches);
        } else {
            clearBtn.style.display = 'none';
            suggestBox.style.display = 'none';
        }
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim().toLowerCase();
            const match = searchDatabase.find(item => 
                item.keywords.some(k => k.includes(query)) || item.label.toLowerCase().includes(query)
            );
            if (match) {
                openPopup(match.target);
                clearMainSearch();
            }
        }
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.smart-search-capsule')) {
            if (suggestBox) suggestBox.style.display = 'none';
        }
    });
}

function renderSuggestions(matches) {
    const suggestBox = document.getElementById('search-suggest-box');
    if (matches.length === 0) {
        suggestBox.innerHTML = `<div class="suggest-empty">ไม่พบข้อมูล ลองค้นหา: รถยนต์, มะเร็ง, เดินทาง</div>`;
        suggestBox.style.display = 'block';
        return;
    }

    suggestBox.innerHTML = matches.map(m => `
        <div class="suggest-item" onclick="selectSearchTarget('${m.target}')">
            ${m.label}
        </div>
    `).join('');
    suggestBox.style.display = 'block';
}

function selectSearchTarget(targetModal) {
    openPopup(targetModal);
    clearMainSearch();
}

function clearMainSearch() {
    const searchInput = document.getElementById('main-search-input');
    const clearBtn = document.getElementById('search-clear-btn');
    const suggestBox = document.getElementById('search-suggest-box');
    if (searchInput) searchInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    if (suggestBox) suggestBox.style.display = 'none';
}

/* ========================================================
   3. ฟังก์ชันคำนวณเบี้ยประกัน AIA
   ======================================================== */
function calculatePayLifePremium(gender, age, sumInsured) {
    if (!payLifeData) return { error: "กำลังโหลดข้อมูลตารางเบี้ย..." };
    if (age < payLifeData.min_age || age > payLifeData.max_age) {
        return { error: `รับประกันอายุ ${payLifeData.min_age} - ${payLifeData.max_age} ปี` };
    }
    if (sumInsured < payLifeData.min_sum_insured) {
        return { error: `ทุนประกันขั้นต่ำ ${payLifeData.min_sum_insured.toLocaleString()} บาท` };
    }

    let baseRate = payLifeData.rates[gender][age.toString()];
    if (!baseRate) return { error: "ไม่พบอัตราเบี้ยสำหรับอายุนี้" };

    let discount = 0;
    if (sumInsured >= 600000) discount = 2.00;
    else if (sumInsured >= 250000) discount = 1.00;

    let netRate = Math.max(0, baseRate - discount);
    let annualPremium = (sumInsured / 1000) * netRate;

    return {
        discount: discount,
        netRate: netRate,
        annualPremium: Math.round(annualPremium)
    };
}

function calculateTermPremium(planKey, gender, age, sumInsured) {
    if (!termData) return { error: "กำลังโหลดข้อมูลตารางเบี้ย..." };
    const plan = termData.plans[planKey];
    if (!plan) return { error: "ไม่พบข้อมูลแผนประกันที่เลือก" };

    if (age < plan.min_age || age > plan.max_age) {
        return { error: `แผน ${plan.name} รับประกันอายุ ${plan.min_age} - ${plan.max_age} ปี` };
    }
    if (sumInsured < termData.min_sum_insured) {
        return { error: `ทุนประกันขั้นต่ำ ${termData.min_sum_insured.toLocaleString()} บาท` };
    }

    let baseRate = plan.rates[gender] ? plan.rates[gender][age.toString()] : null;
    if (!baseRate) return { error: "ไม่พบอัตราเบี้ยสำหรับอายุนี้" };

    let discount = 0;
    if (sumInsured >= 1000000) discount = 1.00;
    else if (sumInsured >= 500000) discount = 0.50;

    let netRate = Math.max(0, baseRate - discount);
    let annualPremium = (sumInsured / 1000) * netRate;

    return {
        discount: discount,
        netRate: netRate,
        annualPremium: Math.round(annualPremium)
    };
}

function syncAiaPlanView(planKey) {
    const viewPayLife = document.getElementById('view-paylife');
    const viewTerm = document.getElementById('view-term');
    if (!viewPayLife || !viewTerm) return;

    if (planKey === 'pay_life_20') {
        viewPayLife.style.display = 'block';
        viewTerm.style.display = 'none';
    } else {
        viewPayLife.style.display = 'none';
        viewTerm.style.display = 'block';
    }
}

function initAiaCalculator() {
    const planSelect = document.getElementById('aia-plan-select');
    const genderSelect = document.getElementById('aia-gender-select');
    const ageInput = document.getElementById('aia-age-input');
    const sumInput = document.getElementById('aia-sum-input');
    const priceDisplay = document.getElementById('aia-premium-result');
    const noteDisplay = document.getElementById('aia-rate-note');

    if (!planSelect || !ageInput || !priceDisplay) return;

    function runCalculation() {
        const planKey = planSelect.value;
        const gender = genderSelect ? genderSelect.value : 'M';
        const age = parseInt(ageInput.value) || 0;
        const sum = parseFloat(sumInput.value) || 0;

        syncAiaPlanView(planKey);

        let result = (planKey === 'pay_life_20') 
            ? calculatePayLifePremium(gender, age, sum) 
            : calculateTermPremium(planKey, gender, age, sum);

        if (result.error) {
            priceDisplay.textContent = result.error;
            priceDisplay.style.fontSize = '0.85rem';
            priceDisplay.style.color = '#ef4444';
            if (noteDisplay) noteDisplay.textContent = '';
        } else {
            priceDisplay.textContent = result.annualPremium.toLocaleString('th-TH') + ' บ./ปี';
            priceDisplay.style.fontSize = '1.35rem';
            priceDisplay.style.color = '#15803d';
            if (noteDisplay) {
                noteDisplay.textContent = `เรต ${result.netRate.toFixed(2)} บ./พัน (ลด ${result.discount.toFixed(2)})`;
            }
        }
    }

    [planSelect, genderSelect, ageInput, sumInput].forEach(el => {
        if (el) el.addEventListener('input', runCalculation);
    });

    runCalculation();
}

/* ========================================================
   4. ควบคุมการเปิด-ปิด POPUP MODALS
   ======================================================== */
function openPopup(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
    }
}

function closePopup(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.style.display = 'none';
        });
        document.body.style.overflow = 'auto';
    }
});

/* ========================================================
   5. ระบบเปิด-ปิด โบรชัวร์แบบประกัน (PDF Viewer)
   ======================================================== */
function openBrochurePdf(pdfPath, title) {
    const frame = document.getElementById('pdf-frame');
    const titleEl = document.getElementById('pdf-viewer-title');
    const externalLink = document.getElementById('pdf-open-external');

    if (titleEl) {
        titleEl.textContent = title || '📄 โบรชัวร์แบบประกัน AIA';
    }

    if (externalLink) {
        externalLink.href = pdfPath;
    }

    if (frame) {
        frame.src = pdfPath + '#toolbar=1&navpanes=0&view=FitH';
    }

    openPopup('popup-pdf-viewer');
}

function closePdfViewer() {
    const modal = document.getElementById('popup-pdf-viewer');
    const frame = document.getElementById('pdf-frame');
    if (frame) {
        frame.src = "";
    }
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

function switchCatalogTab(pillarNumber, clickedBtn) {
    for (let i = 1; i <= 4; i++) {
        const el = document.getElementById(`pillar-content-${i}`);
        if (el) el.style.display = 'none';
    }
    document.querySelectorAll('.pillar-tab').forEach(btn => btn.classList.remove('active'));

    const activeEl = document.getElementById(`pillar-content-${pillarNumber}`);
    if (activeEl) activeEl.style.display = 'block';
    if (clickedBtn) clickedBtn.classList.add('active');
}

// ฟังก์ชันคำนวณเบี้ยกลางตัวเดียว รองรับทุกแผนประกันในระบบ
async function calculatePremium() {
    const planSelect = document.getElementById('aia-plan-select');
    const resultEl = document.getElementById('calculated-premium');
    if (!planSelect) return;

    const selectedOpt = planSelect.selectedOptions[0];
    if (!selectedOpt) return;

    let rateFile = selectedOpt.dataset.rateFile;
    const rateKey = selectedOpt.dataset.rateKey;

    if (!rateFile) {
        if (resultEl) resultEl.textContent = 'ไม่มีข้อมูลเบี้ย';
        return;
    }

    const genderSelect = document.getElementById('aia-gender-select');
    const ageInput = document.getElementById('aia-age-input');
    const sumInput = document.getElementById('aia-sum-input');

    if (!genderSelect || !ageInput || !sumInput) return;

    const gender = genderSelect.value;
    const age = parseInt(ageInput.value, 10);
    const sumAssured = parseFloat(sumInput.value);

    if (isNaN(age) || isNaN(sumAssured)) {
        if (resultEl) resultEl.textContent = '...';
        return;
    }

    // ปรับ Path ให้รองรับทั้ง GitHub Pages Subfolder และ Root
    const cleanRateFile = rateFile.replace(/^\/?(data\/)?/, '');
    const fetchPath = 'data/' + cleanRateFile;

    try {
        const response = await fetch(fetchPath);
        if (!response.ok) {
            console.error("หาไฟล์เรทเบี้ยไม่เจอ:", fetchPath);
            if (resultEl) resultEl.textContent = 'ไม่พบตารางเบี้ย';
            return;
        }

        const rateData = await response.json();

        // 1. ตรวจสอบกรณีเป็นแผนอุบัติเหตุ (คิดตามขั้นอาชีพ)
        if (rateData.by_occ_class || rateData.rates_by_class || rateData.rate_type === 'occupation') {
            const occSelect = document.getElementById('aia-occ-class');
            const occClass = occSelect ? occSelect.value : '1';

            const ratesTable = rateData.rates_by_class || (rateData.rates && rateData.rates.by_class) || rateData.rates;
            
            if (ratesTable && ratesTable[occClass] !== undefined) {
                const ratePerUnit = parseFloat(ratesTable[occClass]);
                
                if (ratePerUnit <= 0) {
                    if (resultEl) resultEl.textContent = 'ไม่รับประกันอาชีพนี้';
                    return;
                }

                const rateUnit = rateData.rate_unit || 1000;
                const finalPrem = (sumAssured / rateUnit) * ratePerUnit;

                if (resultEl) {
                    resultEl.textContent = Number(finalPrem).toLocaleString('th-TH') + " บาท";
                }
                return;
            } else {
                if (resultEl) resultEl.textContent = 'ไม่พบข้อมูลอาชีพ';
                return;
            }
        }

        // แกะชั้นข้อมูล
        let activeGroup = rateData;
        if (rateKey) {
            if (rateData.plans && rateData.plans[rateKey]) {
                activeGroup = rateData.plans[rateKey].rates || rateData.plans[rateKey];
            } else if (rateData.rates && rateData.rates[rateKey]) {
                activeGroup = rateData.rates[rateKey];
            } else if (rateData[rateKey]) {
                activeGroup = rateData[rateKey].rates || rateData[rateKey];
            }
        } else {
            activeGroup = rateData.rates || rateData;
        }

        let genderTable = null;
        if (gender === 'M' || gender === 'ชาย') {
            genderTable = activeGroup['M'] || activeGroup['male'] || activeGroup['ชาย'];
        } else {
            genderTable = activeGroup['F'] || activeGroup['female'] || activeGroup['หญิง'];
        }

        if (!genderTable) {
            if (resultEl) resultEl.textContent = 'ข้อมูลเพศไม่ถูกต้อง';
            return;
        }

        const ratePer1000 = genderTable[age] !== undefined ? genderTable[age] : genderTable[String(age)];

        if (ratePer1000 === undefined) {
            if (resultEl) resultEl.textContent = 'ไม่อยู่ในเกณฑ์อายุ';
            return;
        }

        // ตรวจสอบโครงสร้างเบี้ยแบบช่วงอายุ (เช่น AIA Health CI Hero)
        if (rateData.age_brackets && rateData.rates) {
            const bracket = rateData.age_brackets.find(b => age >= b.range[0] && age <= b.range[1]);
            if (!bracket) {
                if (resultEl) resultEl.textContent = 'ไม่อยู่ในเกณฑ์อายุรับประกัน';
                return;
            }

            let variantKey = rateKey || (selectedOpt.value && selectedOpt.value.includes('balanced') ? 'balanced' : 'begin');
            let planTier = '2M';
            if (sumAssured >= 12000000) planTier = '12M';
            else if (sumAssured >= 6000000) planTier = '6M';
            else planTier = '2M';

            const genderCode = (gender === 'M' || gender === 'ชาย') ? 'M' : 'F';
            const premTable = rateData.rates[variantKey] || rateData.rates['begin'];
            
            if (premTable && premTable[genderCode] && premTable[genderCode][planTier]) {
                const finalPrem = premTable[genderCode][planTier][bracket.key];
                if (finalPrem !== undefined) {
                    if (resultEl) resultEl.textContent = Number(finalPrem).toLocaleString('th-TH') + " บาท";
                    return;
                }
            }
        }

        // คำนวณเบี้ยพื้นฐาน
        let premium = 0;
        const isMedicalGroup = (typeof selectedSubCategory !== 'undefined' && selectedSubCategory === 'medical');

        if (isMedicalGroup && rateData && rateData.rate_unit === 1) {
            premium = ratePer1000;
        } else {
            const rateUnit = (rateData && rateData.rate_unit) ? rateData.rate_unit : 1000;
            premium = (sumAssured / rateUnit) * ratePer1000;
        }

        // ตรวจสอบส่วนลดทุนประกันสูง
        if (rateData.discount_rules && Array.isArray(rateData.discount_rules)) {
            const sortedRules = [...rateData.discount_rules].sort((a, b) => b.min_sum - a.min_sum);
            for (const rule of sortedRules) {
                if (sumAssured >= rule.min_sum) {
                    premium -= (sumAssured / 1000) * rule.discount_per_1000;
                    break;
                }
            }
        } else if (rateData.discount_rule && sumAssured >= rateData.discount_rule.min_sum) {
            premium -= (sumAssured / 1000) * rateData.discount_rule.discount_per_1000;
        }

        // แสดงผลลัพธ์บนหน้าจอ
        const finalAmount = Math.round(premium);
        if (resultEl) {
            resultEl.textContent = finalAmount.toLocaleString('th-TH') + " บาท";
        }

        // ควบคุมการแสดงปุ่มดูผลประโยชน์สะสมทรัพย์
        const savingsArea = document.getElementById('savingsBenefitArea');
        if (savingsArea && planSelect) {
            const currentPlanId = planSelect.value || '';
            const selectedText = (planSelect.selectedOptions && planSelect.selectedOptions[0]) 
                ? planSelect.selectedOptions[0].textContent 
                : '';

            const isSavings = currentPlanId === '5pay10' ||
                              currentPlanId === '15pay25' ||
                              currentPlanId === 'excellent' ||
                              currentPlanId === 'lifetime_income' ||
                              currentPlanId === 'saving_sure' ||
                              currentPlanId === 'aia_savings_endowment' ||
                              currentPlanId.toLowerCase().includes('saving') ||
                              currentPlanId.toLowerCase().includes('endowment') ||
                              selectedText.includes('สะสมทรัพย์') ||
                              selectedText.includes('ออมทรัพย์') ||
                              (typeof selectedSubCategory !== 'undefined' && selectedSubCategory === 'savings');

            savingsArea.style.display = isSavings ? 'block' : 'none';
        }
    } catch (error) {
        console.error("เกิดข้อผิดพลาดในการคำนวณเบี้ย:", error);
        if (resultEl) resultEl.textContent = 'คำนวณไม่สำเร็จ';
    }
}

// ============================================================
// ระบบตัวกรอง 2 ชั้น (Two-Step Filter Engine)
// ============================================================
let allInsurancePlans = [];
let selectedMainType = 'main';
let selectedSubCategory = 'protection';

async function loadInsurancePlans() {
    const select = document.getElementById('aia-plan-select');
    if (!select) return;

    try {
        const response = await fetch('data/aia_plans.json');
        if (!response.ok) throw new Error('โหลดไฟล์แผนประกันไม่สำเร็จ');
        
        allInsurancePlans = await response.json();
        renderFilteredPlans();

    } catch (err) {
        console.error('Error loading plans:', err);
        select.innerHTML = '<option value="">โหลดข้อมูลแผนประกันไม่สำเร็จ</option>';
    }
}

function onTypeTabClick(type) {
    selectedMainType = type;

    const btnMain = document.getElementById('btn-type-main');
    const btnRider = document.getElementById('btn-type-rider');
    const subMainGroup = document.getElementById('subcat-main-group');
    const subRiderGroup = document.getElementById('subcat-rider-group');

    if (type === 'main') {
        btnMain.style.background = '#d32f2f';
        btnMain.style.color = '#ffffff';
        btnMain.style.boxShadow = '0 2px 5px rgba(211,47,47,0.3)';

        btnRider.style.background = 'transparent';
        btnRider.style.color = '#495057';
        btnRider.style.boxShadow = 'none';

        subMainGroup.style.display = 'flex';
        subRiderGroup.style.display = 'none';

        selectedSubCategory = 'protection';
        resetChipStyles(subMainGroup, 0);

    } else {
        btnRider.style.background = '#d32f2f';
        btnRider.style.color = '#ffffff';
        btnRider.style.boxShadow = '0 2px 5px rgba(211,47,47,0.3)';

        btnMain.style.background = 'transparent';
        btnMain.style.color = '#495057';
        btnMain.style.boxShadow = 'none';

        subMainGroup.style.display = 'none';
        subRiderGroup.style.display = 'flex';

        selectedSubCategory = 'medical';
        resetChipStyles(subRiderGroup, 0);
    }

    renderFilteredPlans();
}

function onSubCategoryClick(category, element) {
    selectedSubCategory = category;

    const parent = element.parentElement;
    const chips = parent.querySelectorAll('.subcat-chip');
    chips.forEach(chip => {
        chip.style.background = '#ffffff';
        chip.style.borderColor = '#ced4da';
        chip.style.color = '#495057';
    });

    element.style.background = '#ffebee';
    element.style.borderColor = '#d32f2f';
    element.style.color = '#d32f2f';

    renderFilteredPlans();
}

function resetChipStyles(groupEl, activeIndex) {
    const chips = groupEl.querySelectorAll('.subcat-chip');
    chips.forEach((chip, idx) => {
        if (idx === activeIndex) {
            chip.style.background = '#ffebee';
            chip.style.borderColor = '#d32f2f';
            chip.style.color = '#d32f2f';
        } else {
            chip.style.background = '#ffffff';
            chip.style.borderColor = '#ced4da';
            chip.style.color = '#495057';
        }
    });
}

function renderFilteredPlans() {
    const select = document.getElementById('aia-plan-select');
    if (!select) return;

    select.innerHTML = '';

    const filtered = allInsurancePlans.filter(p => {
        const matchType = (p.type === selectedMainType);
        const matchCat = (p.category === selectedSubCategory);
        return matchType && matchCat;
    });

    if (filtered.length === 0) {
        select.innerHTML = '<option value="">-- ยังไม่มีแผนในหมวดหมู่นี้ --</option>';
        const resultEl = document.getElementById('calculated-premium');
        if (resultEl) resultEl.textContent = '...';
        return;
    }

    filtered.forEach((plan, index) => {
        const opt = document.createElement('option');
        opt.value = plan.id;
        opt.textContent = plan.name;
        opt.dataset.rateFile = plan.rate_file || '';
        opt.dataset.rateKey = plan.rate_key || '';
        opt.dataset.minAge = plan.min_age !== undefined ? plan.min_age : 0;
        opt.dataset.maxAge = plan.max_age || 65;
        opt.dataset.minSum = plan.min_sum || 100000;
        opt.dataset.desc = plan.desc || '';
        opt.dataset.category = plan.category || '';
        opt.dataset.byOccClass = plan.by_occ_class ? 'true' : 'false';

        if (index === 0) opt.selected = true;
        select.appendChild(opt);
    });

    onPlanChanged();
    if (typeof calculatePremium === 'function') {
        calculatePremium();
    }
}

function onPlanChanged() {
    const select = document.getElementById('aia-plan-select');
    if (!select || !select.selectedOptions.length) return;

    const opt = select.selectedOptions[0];
    const descEl = document.getElementById('plan-description');
    const titleEl = document.getElementById('plan-display-name');

    if (titleEl) titleEl.textContent = opt.textContent;
    if (descEl && opt.dataset.desc) descEl.textContent = opt.dataset.desc;

    const sumInput = document.getElementById('aia-sum-input');
    const sumLabel = document.querySelector('label[for="aia-sum-input"]') || 
                     document.getElementById('lbl-sum-insured');

    const planVal = (opt.value || '').toLowerCase();
    const rateType = (opt.dataset && opt.dataset.rateType) ? opt.dataset.rateType.toLowerCase() : '';

    const isOccupationBased = (rateType === 'occupation') || 
                              (opt.dataset && opt.dataset.byOccClass === 'true') ||
                              (planVal === 'aia_adb' || planVal === 'aia_add' || planVal === 'aia_ai');

    const ageGroup = document.getElementById("ageGroup");
    const occGroup = document.getElementById("occClassGroup");

    if (isOccupationBased) {
        if (ageGroup) ageGroup.style.display = "none";
        if (occGroup) occGroup.style.display = "block";
    } else {
        if (ageGroup) ageGroup.style.display = "block";
        if (occGroup) occGroup.style.display = "none";
    }

    const isAccident = isOccupationBased;
    const isWPCI = planVal === 'aia_wpci' || planVal.includes('wpci');
    const isCITopUp = planVal === 'aia_ci_top_up' || planVal.includes('top_up');
    const isCancer = planVal === 'aia_health_cancer' || planVal.includes('cancer');
    const isHB = (typeof selectedSubCategory !== 'undefined' && selectedSubCategory === 'hb') ||
                 planVal.includes('hb');
                 
    const isMedical = (typeof selectedSubCategory !== 'undefined' && selectedSubCategory === 'medical') ||
                      planVal.includes('hero') || planVal.includes('happy') ||
                      planVal.includes('saver') || planVal.includes('starter') ||
                      planVal.includes('infinite') || planVal.includes('health');

    if (isCITopUp) {
        alert("⚠️ เงื่อนไขสำคัญ:\nAIA CI Top Up เป็นบันทึกสลักหลัง ต้องทำแนบท้ายสัญญาเพิ่มเติม AIA CI Plus เสมอ โดยจะได้รับความคุ้มครอง 40% ของทุนประกัน AIA CI Plus");

        if (sumLabel) sumLabel.innerText = "ทุนความคุ้มครอง Top Up (หมายเหตุ: ต้องทำคู่กับ CI Plus):";
        if (sumInput) {
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#fff3cd';
            sumInput.min = "40000";
            sumInput.max = "5000000";
            sumInput.step = "10000";
            if (parseFloat(sumInput.value) > 5000000 || parseFloat(sumInput.value) < 40000) {
                sumInput.value = 400000;
            }
        }
    } else if (isCancer) {
        if (sumLabel) sumLabel.innerText = "จำนวนหน่วยความคุ้มครอง (1 หน่วย = ชีวิต 1 แสน + ชดเชย 1,000 บ./วัน):";
        if (sumInput) {
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#ffffff';
            sumInput.min = "1";
            sumInput.max = "30";
            sumInput.step = "1";
            if (parseFloat(sumInput.value) > 30 || parseFloat(sumInput.value) < 1) {
                sumInput.value = 10;
            }
        }
    } else if (isWPCI) {
        if (sumLabel) sumLabel.innerText = "เบี้ยประกันสัญญาหลักต่อปี (บาท):";
        if (sumInput) {
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#ffffff';
            sumInput.min = "1000";
            sumInput.max = "1000000";
            sumInput.step = "500";
            if (parseFloat(sumInput.value) > 1000000 || parseFloat(sumInput.value) < 1000) {
                sumInput.value = 10000;
            }
        }
    } else if (isAccident) {
        if (sumLabel) sumLabel.innerText = "ทุนประกันอุบัติเหตุที่ต้องการ (บาท):";
        if (sumInput) {
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#ffffff';
            sumInput.min = "100000";
            sumInput.max = "10000000";
            sumInput.step = "50000";
            if (parseFloat(sumInput.value) > 10000000 || parseFloat(sumInput.value) < 100000) {
                sumInput.value = 1000000;
            }
        }
    } else if (isHB) {
        if (sumLabel) sumLabel.innerText = "ค่าชดเชยรายวัน (บาท/วัน):";
        if (sumInput) {
            sumInput.min = "100";
            sumInput.max = "10000";
            sumInput.step = "100";
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#ffffff';
            if (parseFloat(sumInput.value) > 10000 || parseFloat(sumInput.value) < 100) {
                sumInput.value = 1000;
            }
        }
    } else if (isMedical) {
        if (sumLabel) sumLabel.innerText = "แผนความคุ้มครอง (บาท):";
        if (sumInput) {
            const planSum = opt.dataset.minSum ? parseInt(opt.dataset.minSum, 10) : 5000000;
            sumInput.value = planSum;
            sumInput.readOnly = true;
            sumInput.style.backgroundColor = '#f8f9fa';
        }
    } else {
        if (sumLabel) sumLabel.innerText = "ทุนประกันที่ต้องการ (บาท):";
        if (sumInput) {
            sumInput.readOnly = false;
            sumInput.style.backgroundColor = '#ffffff';
            sumInput.min = "50000";
            sumInput.max = "100000000";
            sumInput.step = "10000";
            if (parseFloat(sumInput.value) > 10000000 || parseFloat(sumInput.value) < 50000) {
                sumInput.value = 350000;
            }
        }
    }

    if (typeof calculatePremium === 'function') {
        calculatePremium();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadInsurancePlans();
});

// ฟังก์ชันคำนวณและแสดงผลประโยชน์เงินคืนสะสมทรัพย์แบบไดนามิก
function openSavingsModal() {
    try {
        const planSelect = document.getElementById('aia-plan-select');
        const sumInput = document.getElementById('aia-sum-input');
        const premDisplay = document.getElementById('calculated-premium');

        const selectedPlanId = (planSelect && typeof planSelect.value === 'string') 
            ? planSelect.value.trim() 
            : '';
        const sum = Math.max(0, parseFloat(sumInput ? sumInput.value : 0) || 0);

        const rawPrem = premDisplay ? premDisplay.innerText.replace(/[^0-9.]/g, '') : '';
        const annualPrem = Math.max(0, parseFloat(rawPrem) || 0);

        let plan = null;
        if (Array.isArray(allInsurancePlans) && selectedPlanId) {
            plan = allInsurancePlans.find(p => p && p.id === selectedPlanId);

            if (!plan) {
                const cleanId = selectedPlanId.replace(/^aia_/, '').toLowerCase();
                plan = allInsurancePlans.find(p => {
                    if (!p || !p.id) return false;
                    const pCleanId = p.id.replace(/^aia_/, '').toLowerCase();
                    return pCleanId === cleanId || 
                           (p.rate_file && p.rate_file.toLowerCase().includes(cleanId));
                });
            }

            if (!plan && planSelect && planSelect.selectedOptions.length > 0) {
                const selectedText = planSelect.selectedOptions[0].text.toLowerCase();
                plan = allInsurancePlans.find(p => p && p.name && (
                    selectedText.includes(p.name.toLowerCase()) || 
                    p.name.toLowerCase().includes(selectedText)
                ));
            }
        }

        let payYears = (plan && !isNaN(plan.pay_years)) ? Math.max(1, parseInt(plan.pay_years, 10)) : 0;
        let returnPct = (plan && !isNaN(plan.total_return_pct)) ? Math.max(0, parseFloat(plan.total_return_pct)) : 0;
        let cashbackDesc = (plan && typeof plan.cashback_desc === 'string') ? plan.cashback_desc.trim() : '';
        let maturityDesc = (plan && typeof plan.maturity_desc === 'string') ? plan.maturity_desc.trim() : '';

        const planName = plan ? plan.name : (planSelect && planSelect.selectedOptions.length > 0 ? planSelect.selectedOptions[0].text : '');
        
        if (payYears === 0) {
            const matchPay = planName.match(/ชำระ(?:เบี้ย)?\s*(\d+)\s*ปี/) || planName.match(/(\d+)Pay/i);
            payYears = matchPay ? parseInt(matchPay[1], 10) : 1;
        }

        if (returnPct === 0) {
            const normCheck = (selectedPlanId + ' ' + planName).toLowerCase();
            if (normCheck.includes('15_25') || normCheck.includes('15pay25') || normCheck.includes('15/25')) {
                payYears = 15;
                returnPct = 145;
                if (!cashbackDesc) cashbackDesc = '• เงินคืน 1% ทุกสิ้นปีกรมธรรม์ที่ 1–24 (รวม 24%)';
                if (!maturityDesc) maturityDesc = '• เงินครบกำหนดสัญญาปีที่ 25 รับ 121%';
            } else if (normCheck.includes('sure')) {
                payYears = 10;
                returnPct = 820;
                if (!cashbackDesc) cashbackDesc = '• รับเงินคืนรายงวดตั้งแต่อายุ 60 - 98 ปี รวม 720%';
                if (!maturityDesc) maturityDesc = '• รับเงินก้อนเมื่อครบกำหนดสัญญา ณ อายุ 99 ปี อีก 100%';
            } else if (normCheck.includes('5pay10') || normCheck.includes('5_10') || normCheck.includes('endowment')) {
                payYears = 5;
                returnPct = 500;
                if (!cashbackDesc) cashbackDesc = '• เงินคืน 4% ทุกสิ้นปีกรมธรรม์ที่ 2–9 (รับ 8 ครั้ง รวม 32%)';
                if (!maturityDesc) maturityDesc = '• เงินครบกำหนดสัญญาปีที่ 10 รับ 468%';
            } else if (normCheck.includes('excellent')) {
                payYears = 20;
                returnPct = 340;
                if (!cashbackDesc) cashbackDesc = '• เงินคืน 10% ทุกสิ้นปีกรมธรรม์ที่ 4, 8, 12, 16 (รวม 40%)';
                if (!maturityDesc) maturityDesc = '• เงินครบกำหนดสัญญาปีที่ 20 รับ 300%';
            } else if (normCheck.includes('lifetime')) {
                payYears = 9;
                returnPct = 900;
                if (!cashbackDesc) cashbackDesc = '• รับเงินคืน 1% (ปีที่ 2-10) และ 2% (ปีที่ 11 ถึงอายุ 98 ปี) + สิทธิรับเงินปันผล';
                if (!maturityDesc) maturityDesc = '• รับเงินก้อนการันตีครบสัญญา ณ อายุ 99 ปี สูงสุด 900% + ปันผลเมื่อครบสัญญา';
            }
        }

        const totalPaid = annualPrem * payYears;
        const totalReturn = (sum * returnPct) / 100;
        const profit = totalReturn - totalPaid;
        const taxDeductible = Math.min(annualPrem, 100000);

        const titleDesc = document.querySelector('#popup-savings-benefit p');
        if (titleDesc) titleDesc.innerText = planName || 'แบบประกันสะสมทรัพย์ AIA';

        const elSum = document.getElementById('modalSumAssured');
        if (elSum) elSum.innerText = sum.toLocaleString('th-TH');

        const elAnnual = document.getElementById('modalAnnualPaid');
        if (elAnnual) elAnnual.innerText = annualPrem.toLocaleString('th-TH');

        const elTotalPaid = document.getElementById('modalTotalPaid');
        if (elTotalPaid) elTotalPaid.innerText = `${totalPaid.toLocaleString('th-TH')} บาท (${payYears} ปี)`;

        const elReturnPct = document.getElementById('modalReturnPct');
        if (elReturnPct) elReturnPct.innerText = returnPct;

        const elCashback = document.getElementById('modalCashback');
        if (elCashback) elCashback.innerText = cashbackDesc || 'ตามเงื่อนไขกรมธรรม์';

        const elMaturity = document.getElementById('modalMaturity');
        if (elMaturity) elMaturity.innerText = maturityDesc || 'ตามเงื่อนไขกรมธรรม์';

        const elTotalReturn = document.getElementById('modalTotalReturn');
        if (elTotalReturn) elTotalReturn.innerText = `${totalReturn.toLocaleString('th-TH')} บาท (${returnPct}%)`;

        const elProfit = document.getElementById('modalProfit');
        if (elProfit) {
            elProfit.innerText = (profit >= 0 ? '+' : '') + profit.toLocaleString('th-TH');
            if (elProfit.parentElement) elProfit.parentElement.style.display = 'block';
        }

        const elTaxAmount = document.getElementById('modalTaxAmount');
        if (elTaxAmount) elTaxAmount.innerText = taxDeductible.toLocaleString('th-TH');

        const elTaxYears = document.getElementById('modalTaxYears');
        if (elTaxYears) elTaxYears.innerText = payYears;

        if (typeof openPopup === 'function') {
            openPopup('popup-savings-benefit');
        } else {
            const modal = document.getElementById('popup-savings-benefit');
            if (modal) modal.classList.add('active');
        }

    } catch (err) {
        console.error("Critical Error in openSavingsModal:", err);
    }
}

/* ========================================================
   6. ระบบจัดการลิงก์พันธมิตร (Demo Mode - ปิดลิงก์ภายนอกทั้งหมด)
   ======================================================== */
function openAffiliateProduct(productId) {
    alert(
        "🔗 พื้นที่สำหรับใส่ลิงก์ Affiliate / ระบบพันธมิตรของคุณ\n\n" +
        "ในระบบจริง เมื่อผู้ใช้งานคลิกที่ปุ่มนี้ ระบบจะวิ่งเชื่อมต่อไปยังลิงก์นายหน้า (เช่น AccessTrade, Involve Asia หรือหน้าขายสินค้าของคุณ) โดยตรง\n" +
        "สามารถใส่ลิงก์เพิ่ม ลบออก หรือเว้นว่างไว้ได้ตามต้องการครับ"
    );
}