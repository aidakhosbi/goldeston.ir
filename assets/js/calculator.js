document.addEventListener("DOMContentLoaded", function () {

    const resultBox = document.getElementById("finalPrice");

    function calculateGoldPrice() {

        const weight = parseFloat(document.querySelector('[name="weight"]').value) || 0;
        const price18 = parseFloat(document.querySelector('[name="price"]').value.replace(/,/g, "")) || 0;
        const ejratPercent = parseFloat(document.querySelector('[name="wages"]').value) || 0;
        const profitPercent = parseFloat(document.querySelector('[name="profit"]').value) || 0;
        const taxPercent = parseFloat(document.querySelector('[name="tax"]').value) || 0;
        const carat = parseFloat(document.querySelector('[name="carat"]').value) || 18;
        const stonePrice = parseFloat(document.querySelector('[name="stone"]').value.replace(/,/g, "")) || 0;

        // تبدیل قیمت بر اساس عیار
        const adjustedPricePerGram = price18 * (carat / 18);

        // قیمت خام
        const priceRaw = weight * adjustedPricePerGram;

        // اجرت
        const ejratAmount = priceRaw * (ejratPercent / 100);

        // جمع قبل سود
        const subtotal = priceRaw + ejratAmount;

        // سود
        const profitAmount = subtotal * (profitPercent / 100);

        // مالیات (روی اجرت و سود)
        const taxAmount = (ejratAmount + profitAmount) * (taxPercent / 100);

        // مبلغ نهایی
        const finalPrice = priceRaw + ejratAmount + profitAmount + taxAmount + stonePrice;

        // نمایش نتیجه
        resultBox.textContent = Math.round(finalPrice).toLocaleString("fa-IR");
    }

    const button = document.getElementById("calculateBtn");
    button.addEventListener("click", calculateGoldPrice);


});