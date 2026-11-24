"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const database_1 = require("../config/database");
const Product_1 = require("../models/Product");
const mongoose_1 = __importDefault(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const seedProducts_1 = require("./seedProducts");
const products = seedProducts_1.seedProductsList;
const statePolicies = [
    { stateCode: 'HR', stateName: 'Haryana', minDrinkingAge: 21, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'DL', stateName: 'Delhi', minDrinkingAge: 25, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'MH', stateName: 'Maharashtra', minDrinkingAge: 25, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'GA', stateName: 'Goa', minDrinkingAge: 18, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'KA', stateName: 'Karnataka', minDrinkingAge: 21, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'GJ', stateName: 'Gujarat', minDrinkingAge: 21, openHour: 10, closeHour: 22, isDeliveryAllowed: true },
    { stateCode: 'BR', stateName: 'Bihar', minDrinkingAge: 21, openHour: 10, closeHour: 22, isDeliveryAllowed: true }
];
const nationalDryDays = [
    { date: new Date('2026-01-26T00:00:00.000Z'), reason: 'Republic Day', stateCode: null },
    { date: new Date('2026-08-15T00:00:00.000Z'), reason: 'Independence Day', stateCode: null },
    { date: new Date('2026-10-02T00:00:00.000Z'), reason: 'Gandhi Jayanti', stateCode: null },
    { date: new Date('2026-11-01T00:00:00.000Z'), reason: 'Haryana Day', stateCode: 'HR' }
];
async function seed() {
    try {
        console.log('⏳ Connecting to Database...');
        await (0, database_1.connectDB)();
        const hashedPassword = await bcryptjs_1.default.hash('Password@123', 10);
        // 1. Seed Recruiter Demo Accounts (PostgreSQL)
        console.log('👤 Seeding 1-Click Demo Accounts into PostgreSQL...');
        // Customer
        const customer = await database_1.prisma.user.upsert({
            where: { email: 'customer@drinkit.com' },
            update: {
                name: 'Demo Customer',
                phone: '+919876543210',
                age: 26,
                role: 'USER',
                isVerified: true,
                aadhaarLast4: '4321',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            },
            create: {
                email: 'customer@drinkit.com',
                name: 'Demo Customer',
                phone: '+919876543210',
                age: 26,
                role: 'USER',
                isVerified: true,
                aadhaarLast4: '4321',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            }
        });
        // Default Customer Delivery Address
        const existingAddress = await database_1.prisma.address.findFirst({
            where: { userId: customer.id }
        });
        if (!existingAddress) {
            await database_1.prisma.address.create({
                data: {
                    userId: customer.id,
                    lat: 28.4595,
                    lng: 77.0266,
                    address: 'Cyber Hub, DLF Phase 2, Sector 24, Gurugram, Haryana 122002',
                    landmark: 'Tower B, 4th Floor',
                    isDefault: true
                }
            });
        }
        // Admin
        await database_1.prisma.user.upsert({
            where: { email: 'admin@drinkit.com' },
            update: {
                name: 'Demo Admin',
                phone: '+919876543211',
                age: 30,
                role: 'ADMIN',
                isVerified: true,
                aadhaarLast4: '8899',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            },
            create: {
                email: 'admin@drinkit.com',
                name: 'Demo Admin',
                phone: '+919876543211',
                age: 30,
                role: 'ADMIN',
                isVerified: true,
                aadhaarLast4: '8899',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            }
        });
        // Delivery Partner
        const partner = await database_1.prisma.user.upsert({
            where: { email: 'partner@drinkit.com' },
            update: {
                name: 'Demo Delivery Partner',
                phone: '+919876543212',
                age: 24,
                role: 'DELIVERY_PARTNER',
                isVerified: true,
                aadhaarLast4: '1122',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            },
            create: {
                email: 'partner@drinkit.com',
                name: 'Demo Delivery Partner',
                phone: '+919876543212',
                age: 24,
                role: 'DELIVERY_PARTNER',
                isVerified: true,
                aadhaarLast4: '1122',
                kycMethod: 'AADHAAR_OTP',
                verifiedAt: new Date(),
                password: hashedPassword
            }
        });
        // Partner Delivery Profile
        await database_1.prisma.deliveryProfile.upsert({
            where: { userId: partner.id },
            update: {
                vehicleType: 'EV Bike',
                vehicleNumber: 'HR26DK1234',
                isOnline: true,
                currentLocationLat: 28.4595,
                currentLocationLng: 77.0266
            },
            create: {
                userId: partner.id,
                vehicleType: 'EV Bike',
                vehicleNumber: 'HR26DK1234',
                isOnline: true,
                currentLocationLat: 28.4595,
                currentLocationLng: 77.0266
            }
        });
        console.log('✅ Seeded 3 Demo Accounts (customer@drinkit.com, admin@drinkit.com, partner@drinkit.com)');
        // 2. Seed State Excise Policies (PostgreSQL)
        console.log('🏛️ Seeding State Excise Policies into PostgreSQL...');
        for (const policy of statePolicies) {
            await database_1.prisma.statePolicy.upsert({
                where: { stateCode: policy.stateCode },
                update: policy,
                create: policy
            });
        }
        console.log(`✅ Seeded ${statePolicies.length} State Policies`);
        // 3. Seed Dry Days (PostgreSQL)
        console.log('🚫 Seeding Dry Days into PostgreSQL...');
        await database_1.prisma.dryDay.deleteMany({});
        for (const dd of nationalDryDays) {
            await database_1.prisma.dryDay.create({
                data: dd
            });
        }
        console.log(`✅ Seeded ${nationalDryDays.length} National & State Dry Days`);
        // 4. Seed Products (MongoDB)
        console.log('🌱 Fetching real product images from keyless public APIs (Open Food Facts & TheCocktailDB)...');
        let productsToSeed;
        try {
            productsToSeed = await (0, seedProducts_1.getSeedProductsAsync)();
        }
        catch (fetchErr) {
            console.warn('⚠️ Public API image fetching failed, falling back to catalog defaults:', fetchErr);
            productsToSeed = seedProducts_1.seedProductsList;
        }
        console.log('🗑️ Clearing existing products in MongoDB...');
        await Product_1.Product.deleteMany({});
        console.log('🌱 Inserting verified products into MongoDB...');
        const inserted = await Product_1.Product.insertMany(productsToSeed);
        console.log(`✅ Successfully seeded ${inserted.length} products!`);
        await mongoose_1.default.disconnect();
        await database_1.prisma.$disconnect();
        console.log('👋 Seeding complete. All database connections closed.');
        process.exit(0);
    }
    catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}
seed();
