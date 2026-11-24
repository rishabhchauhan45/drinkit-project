"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enforceExciseCompliance = exports.STATE_NAMES = void 0;
const database_1 = require("../config/database");
const Product_1 = require("../models/Product");
exports.STATE_NAMES = {
    HR: 'Haryana',
    DL: 'Delhi',
    MH: 'Maharashtra',
    KA: 'Karnataka',
    GA: 'Goa',
    GJ: 'Gujarat',
    BR: 'Bihar',
    UP: 'Uttar Pradesh',
    TS: 'Telangana',
    TN: 'Tamil Nadu',
    KL: 'Kerala',
    WB: 'West Bengal',
    RJ: 'Rajasthan',
    PB: 'Punjab',
    MP: 'Madhya Pradesh',
    AP: 'Andhra Pradesh',
    UK: 'Uttarakhand',
    JH: 'Jharkhand',
    CH: 'Chandigarh',
    IN: 'India'
};
// City & Region keywords to State Code with strict word boundary checks
const CITY_TO_STATE = [
    // Delhi & NCR
    { pattern: /\b(delhi|new\s*delhi|ncr|connaught\s*place|hauz\s*khas|saket|dwarka|rohini|janakpuri|lajpat\s*nagar|karol\s*bagh)\b/i, code: 'DL' },
    // Haryana
    { pattern: /\b(haryana|gurgaon|gurugram|faridabad|panipat|sonipat|ambala|karnal|cyber\s*hub|cyber\s*city|dlf)\b/i, code: 'HR' },
    // Maharashtra
    { pattern: /\b(maharashtra|mumbai|bombay|pune|nagpur|thane|navi\s*mumbai|nashik|bandra|andheri|worli|powai)\b/i, code: 'MH' },
    // Karnataka
    { pattern: /\b(karnataka|bangalore|bengaluru|mysore|mysuru|mangalore|mangaluru|hubli|whitefield|koramangala|electronic\s*city)\b/i, code: 'KA' },
    // Goa (Must use word boundaries or full words so "Nagar" or "Bangalore" NEVER matches "GA")
    { pattern: /\b(goa|panaji|panjim|margao|vasco|mapusa|calangute|candolim|anjuna|baga|north\s*goa|south\s*goa)\b/i, code: 'GA' },
    // Gujarat
    { pattern: /\b(gujarat|ahmedabad|surat|vadodara|rajkot|gandhinagar|bhavnagar|jamnagar)\b/i, code: 'GJ' },
    // Bihar
    { pattern: /\b(bihar|patna|gaya|bhagalpur|muzaffarpur|darbhanga)\b/i, code: 'BR' },
    // Uttar Pradesh
    { pattern: /\b(uttar\s*pradesh|up|noida|greater\s*noida|ghaziabad|lucknow|kanpur|varanasi|agra|prayagraj|meerut)\b/i, code: 'UP' },
    // Telangana
    { pattern: /\b(telangana|hyderabad|secunderabad|warangal|cyberabad|hitech\s*city|gachibowli)\b/i, code: 'TS' },
    // Tamil Nadu
    { pattern: /\b(tamil\s*nadu|chennai|madras|coimbatore|madurai|tiruchirappalli|salem)\b/i, code: 'TN' },
    // Kerala
    { pattern: /\b(kerala|kochi|cochin|thiruvananthapuram|trivandrum|kozhikode|calicut)\b/i, code: 'KL' },
    // West Bengal
    { pattern: /\b(west\s*bengal|kolkata|calcutta|howrah|siliguri|durgapur)\b/i, code: 'WB' },
    // Rajasthan
    { pattern: /\b(rajasthan|jaipur|jodhpur|udaipur|kota|bikaner|ajmer)\b/i, code: 'RJ' },
    // Punjab & Chandigarh
    { pattern: /\b(punjab|chandigarh|ludhiana|amritsar|jalandhar|patiala|mohali)\b/i, code: 'PB' },
    // Madhya Pradesh
    { pattern: /\b(madhya\s*pradesh|bhopal|indore|gwalior|jabalpur|ujjain)\b/i, code: 'MP' },
    // Andhra Pradesh
    { pattern: /\b(andhra\s*pradesh|visakhapatnam|vizag|vijayawada|guntur|tirupati)\b/i, code: 'AP' },
];
const STATE_CODE_REGEX = /\b(HR|DL|MH|KA|GA|GJ|BR|UP|TS|TN|KL|WB|RJ|PB|MP|AP|UK|JH|CH)\b/i;
function getStateFromPinCode(text) {
    const pinMatch = text.match(/\b([1-8][0-9]{5})\b/);
    if (!pinMatch)
        return null;
    const pin = parseInt(pinMatch[1], 10);
    if (pin >= 110001 && pin <= 110099)
        return 'DL';
    if (pin >= 121001 && pin <= 136135)
        return 'HR';
    if (pin >= 140001 && pin <= 160071)
        return 'PB';
    if (pin >= 201001 && pin <= 285999)
        return 'UP';
    if (pin >= 301001 && pin <= 345999)
        return 'RJ';
    if (pin >= 360001 && pin <= 396999)
        return 'GJ';
    if (pin >= 403001 && pin <= 403999)
        return 'GA';
    if (pin >= 400001 && pin <= 445999)
        return 'MH';
    if (pin >= 450001 && pin <= 497999)
        return 'MP';
    if (pin >= 500001 && pin <= 509999)
        return 'TS';
    if (pin >= 515001 && pin <= 535999)
        return 'AP';
    if (pin >= 560001 && pin <= 591999)
        return 'KA';
    if (pin >= 600001 && pin <= 643999)
        return 'TN';
    if (pin >= 670001 && pin <= 695999)
        return 'KL';
    if (pin >= 700001 && pin <= 743999)
        return 'WB';
    if (pin >= 800001 && pin <= 855999)
        return 'BR';
    return null;
}
async function resolveStateCode(req) {
    const { stateCode: explicitCode, state: explicitState, address, addressId } = req.body;
    // 1. Explicit state code if passed
    if (explicitCode && typeof explicitCode === 'string') {
        const code = explicitCode.trim().toUpperCase();
        if (exports.STATE_NAMES[code])
            return code;
    }
    // 2. Explicit state name if passed
    if (explicitState && typeof explicitState === 'string') {
        for (const item of CITY_TO_STATE) {
            if (item.pattern.test(explicitState))
                return item.code;
        }
    }
    // 3. Inspect address in request body (string or object)
    let rawAddressStr = '';
    if (typeof address === 'string') {
        rawAddressStr = address;
    }
    else if (address && typeof address === 'object') {
        if (address.stateCode && exports.STATE_NAMES[address.stateCode.toUpperCase()]) {
            return address.stateCode.toUpperCase();
        }
        rawAddressStr = `${address.address || ''} ${address.city || ''} ${address.state || ''} ${address.pincode || ''}`;
    }
    // 4. If addressId is provided, look up address record from PostgreSQL
    if (!rawAddressStr.trim() && addressId) {
        try {
            const dbAddr = await database_1.prisma.address.findUnique({ where: { id: addressId } });
            if (dbAddr?.address) {
                rawAddressStr = dbAddr.address;
            }
        }
        catch { }
    }
    // 5. If still empty and user is authenticated, look up user's default saved address
    if (!rawAddressStr.trim() && req.user?.id) {
        try {
            const userAddr = await database_1.prisma.address.findFirst({
                where: { userId: req.user.id },
                orderBy: { isDefault: 'desc' }
            });
            if (userAddr?.address) {
                rawAddressStr = userAddr.address;
            }
        }
        catch { }
    }
    // Parse rawAddressStr if available
    if (rawAddressStr.trim()) {
        // A. Check PIN code first for high accuracy
        const pinState = getStateFromPinCode(rawAddressStr);
        if (pinState)
            return pinState;
        // B. Check City / Region pattern match
        for (const item of CITY_TO_STATE) {
            if (item.pattern.test(rawAddressStr))
                return item.code;
        }
        // C. Check isolated 2-letter state code token (\bHR\b, \bDL\b, etc.)
        const codeMatch = rawAddressStr.match(STATE_CODE_REGEX);
        if (codeMatch) {
            return codeMatch[1].toUpperCase();
        }
    }
    // Safe fallback default: 'DL' (Delhi / NCR) - never defaults to Goa!
    return 'DL';
}
const ALCOHOL_CATEGORIES = ['WHISKEY', 'VODKA', 'RUM', 'GIN', 'WINE', 'BEER'];
const enforceExciseCompliance = async (req, res, next) => {
    try {
        const { products } = req.body;
        // 1. Determine if the order contains alcoholic beverages
        let hasAlcohol = true; // Safe default
        if (Array.isArray(products) && products.length > 0) {
            const productIds = products.map((p) => p.productId).filter(Boolean);
            if (productIds.length > 0) {
                const dbProducts = await Product_1.Product.find({ _id: { $in: productIds } });
                hasAlcohol = dbProducts.some(p => ALCOHOL_CATEGORIES.includes(p.category?.toUpperCase()) || (p.abv && p.abv > 0));
            }
        }
        // If order has zero alcohol (e.g. snacks/mixers only), bypass excise restrictions
        if (!hasAlcohol) {
            return next();
        }
        // 2. Extract State Code accurately using city/state/PIN analysis
        const stateCode = await resolveStateCode(req);
        // 3. Fetch State Policy from PostgreSQL (with universal default fallback)
        let policy = await database_1.prisma.statePolicy.findUnique({
            where: { stateCode }
        });
        if (!policy) {
            // Fallback default policy for all Indian states: 21+ legal age, 10:00-22:00 IST delivery allowed
            policy = {
                id: `default-${stateCode}`,
                stateCode: stateCode,
                stateName: exports.STATE_NAMES[stateCode] || `${stateCode} State`,
                minDrinkingAge: 21,
                openHour: 10,
                closeHour: 22,
                isDeliveryAllowed: true,
                createdAt: new Date(),
                updatedAt: new Date()
            };
        }
        // Check Rule A: Delivery Allowed in this State
        if (!policy.isDeliveryAllowed) {
            return res.status(403).json({
                success: false,
                complianceCode: 'EXCISE_DELIVERY_PROHIBITED',
                state: policy.stateName,
                stateCode: policy.stateCode,
                error: `Alcohol delivery is prohibited by state excise law in ${policy.stateName} (Dry / Non-Delivery State).`
            });
        }
        // Check Rule B: Age Verification & Legal Drinking Age
        const user = await database_1.prisma.user.findUnique({ where: { id: req.user.id } });
        if (!user) {
            return res.status(401).json({ success: false, error: 'User authentication required' });
        }
        if (!user.isVerified) {
            return res.status(403).json({
                success: false,
                complianceCode: 'AGE_VERIFICATION_REQUIRED',
                error: 'Government ID & AI age verification is mandatory to purchase alcoholic beverages under state excise regulations.'
            });
        }
        if (user.age < policy.minDrinkingAge) {
            return res.status(403).json({
                success: false,
                complianceCode: 'UNDERAGE_PURCHASE_ATTEMPT',
                state: policy.stateName,
                minDrinkingAge: policy.minDrinkingAge,
                userAge: user.age,
                error: `Legal drinking age in ${policy.stateName} is ${policy.minDrinkingAge} years. Your verified age (${user.age}) does not meet the minimum requirement.`
            });
        }
        // Check Rule C: Operating Excise Hours (IST: UTC + 5:30)
        const bypassExciseHours = process.env.BYPASS_EXCISE_HOURS === 'true';
        const now = new Date();
        const istOffset = 5.5 * 60 * 60 * 1000;
        const istTime = new Date(now.getTime() + istOffset);
        const currentHour = istTime.getUTCHours();
        const currentMinute = istTime.getUTCMinutes();
        const timeFormatted = `${currentHour.toString().padStart(2, '0')}:${currentMinute.toString().padStart(2, '0')} IST`;
        if (!bypassExciseHours) {
            if (currentHour < policy.openHour || currentHour >= policy.closeHour) {
                const openFormatted = `${policy.openHour.toString().padStart(2, '0')}:00`;
                const closeFormatted = `${policy.closeHour.toString().padStart(2, '0')}:00`;
                return res.status(403).json({
                    success: false,
                    complianceCode: 'OUTSIDE_EXCISE_HOURS',
                    state: policy.stateName,
                    openHour: policy.openHour,
                    closeHour: policy.closeHour,
                    currentTime: timeFormatted,
                    error: `Alcohol sales and delivery in ${policy.stateName} are strictly restricted to excise hours (${openFormatted} - ${closeFormatted} IST). Current time is ${timeFormatted}.`
                });
            }
        }
        else {
            console.log(`ℹ️ [ExciseCompliance] Bypassing excise hours (${policy.openHour}:00 - ${policy.closeHour}:00 IST) via BYPASS_EXCISE_HOURS=true`);
        }
        // Check Rule D: Dry Day Prohibitions
        const istMonth = istTime.getUTCMonth(); // 0-indexed
        const istDay = istTime.getUTCDate();
        const dryDays = await database_1.prisma.dryDay.findMany({
            where: {
                OR: [
                    { stateCode: null },
                    { stateCode: policy.stateCode }
                ]
            }
        });
        const activeDryDay = dryDays.find(d => {
            const dDate = new Date(d.date);
            return dDate.getUTCDate() === istDay && dDate.getUTCMonth() === istMonth;
        });
        if (activeDryDay) {
            const isNationwide = !activeDryDay.stateCode;
            return res.status(403).json({
                success: false,
                complianceCode: 'DRY_DAY_PROHIBITION',
                reason: activeDryDay.reason,
                scope: isNationwide ? 'Nationwide Dry Day' : `${policy.stateName} State Dry Day`,
                error: `Orders blocked: Today is an official Dry Day (${activeDryDay.reason}) in ${isNationwide ? 'India' : policy.stateName}. Alcohol sale and delivery are strictly prohibited by law.`
            });
        }
        // Attach verified policy to request and continue
        req.statePolicy = policy;
        next();
    }
    catch (error) {
        console.error('Excise Compliance Middleware Error:', error);
        res.status(500).json({ success: false, error: 'Internal server error while evaluating excise compliance' });
    }
};
exports.enforceExciseCompliance = enforceExciseCompliance;
