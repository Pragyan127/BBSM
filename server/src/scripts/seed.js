/**
 * Seed — 30 real BBSM stores across Nepal + 51 products + inventory
 * Run: node src/scripts/seed.js
 */
import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dir = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dir, '../../.env') });

import mongoose from 'mongoose';
import { Store } from '../models/Store.js';
import { Product } from '../models/Product.js';
import { Inventory } from '../models/Inventory.js';
import { User } from '../models/User.js';

// ── 29 BBSM Stores ────────────────────────────────────────────────
// 21 active (incl. 4 recently reopened) + 8 under reconstruction
// Source: official BBSM branch list, May 2026
const STORES = [
  // ── Active — Kathmandu Valley ─────────────────────────────────
  {
    code:'ANAMNAGAR',   name:'Bhat-Bhateni Anamnagar',
    address:'Anamnagar, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3265, 27.7025] },
    status:'active', phone:'01-4246161',
  },
  {
    code:'BALAJU',      name:'Bhat-Bhateni Balaju',
    address:'Balaju, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3055, 27.7315] },
    status:'active', phone:'01-4361711',
  },
  {
    code:'BHAKTAPUR',   name:'Bhat-Bhateni Bhaktapur',
    address:'Thimi / Radheradhe, Bhaktapur', city:'Bhaktapur', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3787, 27.6775] },
    status:'active', phone:'01-6610234',
  },
  {
    code:'KALANKI',     name:'Bhat-Bhateni Kalanki',
    address:'Kalanki Chowk, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.2811, 27.6937] },
    status:'active', phone:'01-5100450',
  },
  {
    code:'PATAN',       name:'Bhat-Bhateni Patan',
    address:'Krishna Galli, Lalitpur', city:'Lalitpur', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3197, 27.6806] },
    status:'active', phone:'01-5542021',
  },
  {
    code:'SANAGAUN',    name:'Bhat-Bhateni Sanagaun',
    address:'Sanagaun, Lalitpur', city:'Lalitpur', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3475, 27.6534] },
    status:'active', phone:'01-5560890',
  },
  {
    code:'SATDOBATO',   name:'Bhat-Bhateni Satdobato',
    address:'Satdobato, Lalitpur', city:'Lalitpur', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3245, 27.6582] },
    status:'active',
  },
  {
    code:'TOKHA',       name:'Bhat-Bhateni Tokha',
    address:'Tokha, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3305, 27.7562] },
    status:'active',
  },
  {
    code:'TRIPURESHWOR',name:'Bhat-Bhateni Tripureshwor',
    address:'UWTC, Tripureshwor, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3142, 27.6953] },
    status:'active', phone:'01-4782626',
  },
  // Reopened after protests
  {
    code:'MAHARAJGUNJ', name:'Bhat-Bhateni Maharajgunj',
    address:'Maharajgunj, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3330, 27.7354] },
    status:'active',
    statusNote:'Reopened February 2026 after repairs from 2024 protest damage.',
    phone:'01-4722880',
  },
  {
    code:'KOTESHWOR',   name:'Bhat-Bhateni Koteshwor',
    address:'Koteshwor, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3468, 27.6766] },
    status:'active',
    statusNote:'Reopened February 2026 after repairs from 2024 protest damage.',
    phone:'01-4601230',
  },

  // ── Active — Outside Valley ───────────────────────────────────
  {
    code:'BHAIRAHAWA',  name:'Bhat-Bhateni Bhairahawa',
    address:'Siddharthanagar, Rupandehi', city:'Bhairahawa', province:'Lumbini',
    location:{ type:'Point', coordinates:[83.4475, 27.5065] },
    status:'active', phone:'071-540678',
  },
  {
    code:'BIRGUNJ',     name:'Bhat-Bhateni Birgunj',
    address:'Parsa, Birgunj', city:'Birgunj', province:'Madhesh',
    location:{ type:'Point', coordinates:[84.8778, 27.0125] },
    status:'active', phone:'051-523890',
  },
  {
    code:'DHANGADHI',   name:'Bhat-Bhateni Dhangadhi',
    address:'Kailali, Dhangadhi', city:'Dhangadhi', province:'Sudurpashchim',
    location:{ type:'Point', coordinates:[80.5960, 28.7058] },
    status:'active', phone:'091-524567',
  },
  {
    code:'ITAHARI',     name:'Bhat-Bhateni Itahari',
    address:'BP Highway, Itahari Bazaar, Sunsari', city:'Itahari', province:'Koshi',
    location:{ type:'Point', coordinates:[87.2786, 26.6561] },
    status:'active',
  },
  {
    code:'JANAKPUR',    name:'Bhat-Bhateni Janakpur',
    address:'Janaki Chowk, Dhanusha', city:'Janakpur', province:'Madhesh',
    location:{ type:'Point', coordinates:[85.9248, 26.7288] },
    status:'active', phone:'041-520134',
  },
  {
    code:'NEPALGUNJ',   name:'Bhat-Bhateni Nepalgunj',
    address:'Banke, Nepalgunj', city:'Nepalgunj', province:'Lumbini',
    location:{ type:'Point', coordinates:[81.6294, 28.0615] },
    status:'active', phone:'081-523456',
  },
  {
    code:'TALCHOWK',    name:'Bhat-Bhateni Tal Chowk Pokhara',
    address:'Tal Chowk, Pokhara', city:'Pokhara', province:'Gandaki',
    location:{ type:'Point', coordinates:[84.0532, 28.1963] },
    status:'active', phone:'061-530234',
  },
  {
    code:'TANDI',       name:'Bhat-Bhateni Tandi',
    address:'Ratna Nagar, Chitwan', city:'Ratna Nagar', province:'Bagmati',
    location:{ type:'Point', coordinates:[84.5042, 27.6253] },
    status:'active', phone:'056-523120',
  },
  // Reopened after protests
  {
    code:'BHARATPUR',   name:'Bhat-Bhateni Bharatpur',
    address:'Bharatpur, Chitwan', city:'Bharatpur', province:'Bagmati',
    location:{ type:'Point', coordinates:[84.4293, 27.6792] },
    status:'active',
    statusNote:'Reopened April 2026 after full reconstruction following 2024 protest damage.',
  },
  {
    code:'POKHARANEW',  name:'Bhat-Bhateni Pokhara New Road',
    address:'New Road, Kaski, Pokhara', city:'Pokhara', province:'Gandaki',
    location:{ type:'Point', coordinates:[83.9856, 28.2140] },
    status:'active',
    statusNote:'Reopened May 2026 after reconstruction following 2024 protest damage.',
    phone:'061-532100',
  },

  // ── Under Reconstruction (2024 protest damage) ────────────────
  {
    code:'NAXAL',       name:'Bhat-Bhateni Naxal',
    address:'Naxal Bhagawati, Kathmandu (Flagship)', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3262, 27.7144] },
    status:'maintenance',
    statusNote:'Flagship store completely razed during 2024 protests. Full reconstruction underway; targeted reopening mid-to-late 2026.',
    phone:'01-4413530',
  },
  {
    code:'BOUDDHA',     name:'Bhat-Bhateni Bouddha',
    address:'Bouddha, Kathmandu', city:'Kathmandu', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.3533, 27.7215] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
  },
  {
    code:'DAMAK',       name:'Bhat-Bhateni Damak',
    address:'Damak Bazaar, Jhapa', city:'Damak', province:'Koshi',
    location:{ type:'Point', coordinates:[87.6715, 26.6631] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
  },
  {
    code:'BIRATNAGAR',  name:'Bhat-Bhateni Biratnagar',
    address:'Traffic Chowk, Morang, Biratnagar', city:'Biratnagar', province:'Koshi',
    location:{ type:'Point', coordinates:[87.2796, 26.4678] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
    phone:'021-527890',
  },
  {
    code:'BIRTAMODE',   name:'Bhat-Bhateni Birtamode',
    address:'Birtamode, Jhapa', city:'Birtamode', province:'Koshi',
    location:{ type:'Point', coordinates:[87.9897, 26.6346] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
  },
  {
    code:'BUTWAL',      name:'Bhat-Bhateni Butwal',
    address:'Rupandehi, Butwal', city:'Butwal', province:'Lumbini',
    location:{ type:'Point', coordinates:[83.4568, 27.6997] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
  },
  {
    code:'DHARAN',      name:'Bhat-Bhateni Dharan',
    address:'BP Chowk, Sunsari, Dharan', city:'Dharan', province:'Koshi',
    location:{ type:'Point', coordinates:[87.2798, 26.8123] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
    phone:'025-520456',
  },
  {
    code:'HETAUDA',     name:'Bhat-Bhateni Hetauda',
    address:'Makwanpur, Hetauda', city:'Hetauda', province:'Bagmati',
    location:{ type:'Point', coordinates:[85.0326, 27.4287] },
    status:'maintenance',
    statusNote:'Completely razed during 2024 protests. Under reconstruction; targeted reopening mid-to-late 2026.',
    phone:'057-522340',
  },
];

// ── Products — 150+ items (heavy Nepali focus) ───────────────────
const I = (url) => [url]; // image helper

const PRODUCTS = [
  // ── VEGETABLES & FRUITS ──────────────────────────────────────────
  { sku:'VF001', barcode:'8901030090418', name:'Fresh Tomato',                slug:'fresh-tomato',                brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:55,  mrp:70,  emoji:'🍅', tags:['vegetable','tomato','sabji'] },
  { sku:'VF002', barcode:'8901030090419', name:'Potato (Aloo)',               slug:'potato-aloo',                 brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:40,  mrp:50,  emoji:'🥔', tags:['vegetable','aloo','potato'] },
  { sku:'VF003', barcode:'8901030090420', name:'Onion (Pyaj)',                slug:'onion-pyaj',                  brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:45,  mrp:60,  emoji:'🧅', tags:['vegetable','onion','pyaj'] },
  { sku:'VF004', barcode:'8901030090421', name:'Green Cabbage (Banda Gobi)', slug:'green-cabbage',               brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 pc',    price:35,  mrp:50,  emoji:'🥬', tags:['vegetable','cabbage','banda gobi'] },
  { sku:'VF005', barcode:'8901030090422', name:'Banana (Kera)',               slug:'banana-kera',                 brand:'Local Farm',       category:'Vegetables & Fruits', unit:'12 pcs',  price:80,  mrp:100, emoji:'🍌', tags:['fruit','banana','kera'] },
  { sku:'VF006', barcode:'8901030090423', name:'Apple (Syau)',                slug:'apple-syau',                  brand:'Imported',         category:'Vegetables & Fruits', unit:'1 kg',    price:180, mrp:220, emoji:'🍎', tags:['fruit','apple','syau'] },
  { sku:'VF007', barcode:'8901030090424', name:'Cauliflower (Fulkobi)',       slug:'cauliflower',                 brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 pc',    price:40,  mrp:55,  emoji:'🥦', tags:['vegetable','cauliflower','fulkobi'] },
  { sku:'VF008', barcode:'8901030090425', name:'Green Chilli (Hariyo Khursani)', slug:'green-chilli',            brand:'Local Farm',       category:'Vegetables & Fruits', unit:'200 g',   price:25,  mrp:35,  emoji:'🌶️', tags:['vegetable','chilli','khursani'] },
  { sku:'VF009', barcode:'8901030090426', name:'Ginger (Aduwa)',              slug:'ginger-aduwa',                brand:'Local Farm',       category:'Vegetables & Fruits', unit:'200 g',   price:30,  mrp:40,  emoji:'🫚', tags:['spice','ginger','aduwa'] },
  { sku:'VF010', barcode:'8901030090427', name:'Garlic (Lasun)',              slug:'garlic-lasun',                brand:'Local Farm',       category:'Vegetables & Fruits', unit:'200 g',   price:55,  mrp:70,  emoji:'🧄', tags:['spice','garlic','lasun'] },
  { sku:'VF011', barcode:'8901030090428', name:'Radish (Mula)',               slug:'radish-mula',                 brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:30,  mrp:40,  emoji:'🥕', tags:['vegetable','radish','mula'] },
  { sku:'VF012', barcode:'8901030090429', name:'Spinach (Palungo Saag)',      slug:'spinach-palungo',             brand:'Local Farm',       category:'Vegetables & Fruits', unit:'500 g',   price:30,  mrp:40,  emoji:'🥬', tags:['vegetable','saag','palungo','spinach'] },
  { sku:'VF013', barcode:'8901030090430', name:'Bitter Gourd (Tite Karela)',  slug:'bitter-gourd-karela',         brand:'Local Farm',       category:'Vegetables & Fruits', unit:'500 g',   price:40,  mrp:55,  emoji:'🥒', tags:['vegetable','karela','bitter gourd','tite'] },
  { sku:'VF014', barcode:'8901030090431', name:'Cucumber (Kakro)',            slug:'cucumber-kakro',              brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:35,  mrp:45,  emoji:'🥒', tags:['vegetable','cucumber','kakro'] },
  { sku:'VF015', barcode:'8901030090432', name:'Carrot (Gajar)',              slug:'carrot-gajar',                brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:45,  mrp:60,  emoji:'🥕', tags:['vegetable','carrot','gajar'] },
  { sku:'VF016', barcode:'8901030090433', name:'Pumpkin (Farsi)',             slug:'pumpkin-farsi',               brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:30,  mrp:40,  emoji:'🎃', tags:['vegetable','pumpkin','farsi','squash'] },
  { sku:'VF017', barcode:'8901030090434', name:'Green Beans (Simi)',          slug:'green-beans-simi',            brand:'Local Farm',       category:'Vegetables & Fruits', unit:'500 g',   price:35,  mrp:50,  emoji:'🫛', tags:['vegetable','beans','simi'] },
  { sku:'VF018', barcode:'8901030090435', name:'Mango (Aanp)',                slug:'mango-aanp',                  brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:120, mrp:150, emoji:'🥭', tags:['fruit','mango','aanp'] },
  { sku:'VF019', barcode:'8901030090436', name:'Papaya (Mewa)',               slug:'papaya-mewa',                 brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 pc',    price:80,  mrp:100, emoji:'🍈', tags:['fruit','papaya','mewa'] },
  { sku:'VF020', barcode:'8901030090437', name:'Lemon (Kagati)',              slug:'lemon-kagati',                brand:'Local Farm',       category:'Vegetables & Fruits', unit:'6 pcs',   price:30,  mrp:40,  emoji:'🍋', tags:['fruit','lemon','kagati'] },
  { sku:'VF021', barcode:'8901030090438', name:'Sweet Potato (Sakharkhanda)', slug:'sweet-potato-sakharkhanda',   brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:50,  mrp:65,  emoji:'🍠', tags:['vegetable','sweet potato','sakharkhanda'] },
  { sku:'VF022', barcode:'8901030090439', name:'Yam (Tarul)',                 slug:'yam-tarul',                   brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:55,  mrp:70,  emoji:'🍠', tags:['vegetable','yam','tarul'] },
  { sku:'VF023', barcode:'8901030090440', name:'Tama (Bamboo Shoots)',        slug:'tama-bamboo-shoots',          brand:'Local',            category:'Vegetables & Fruits', unit:'200 g',   price:80,  mrp:100, emoji:'🎍',
    images: I('https://img.drz.lazcdn.com/static/np/p/e55dc5daef9cb7dba19deeff55b56d8c.jpg_720x720q80.jpg'),
    tags:['vegetable','tama','bamboo','fermented'] },
  { sku:'VF024', barcode:'8901030090441', name:'Gundruk (Fermented Mustard Leaf)', slug:'gundruk',               brand:'Local',            category:'Vegetables & Fruits', unit:'200 g',   price:180, mrp:220, emoji:'🥬',
    images: I('https://img.drz.lazcdn.com/static/np/p/acfe7d84142dccef916069522a8c7375.jpg_720x720q80.jpg'),
    tags:['gundruk','fermented','nepali','traditional'] },
  { sku:'VF025', barcode:'8901030090442', name:'Sinki (Fermented Radish)',    slug:'sinki',                       brand:'Local',            category:'Vegetables & Fruits', unit:'100 g',   price:120, mrp:150, emoji:'🥒',
    images: I('https://img.drz.lazcdn.com/static/np/p/9308a1b135ce33c6982e92eda31e9c2b.jpg_720x720q80.jpg'),
    tags:['sinki','fermented','radish','nepali','traditional'] },
  { sku:'VF026', barcode:'8901030090443', name:'Mushroom (Ch\'yau)',          slug:'mushroom-chyau',              brand:'Local Farm',       category:'Vegetables & Fruits', unit:'250 g',   price:90,  mrp:120, emoji:'🍄', tags:['mushroom','chyau','fungus'] },
  { sku:'VF027', barcode:'8901030090444', name:'Fenugreek Leaves (Methi)',    slug:'methi-fenugreek',             brand:'Local Farm',       category:'Vegetables & Fruits', unit:'300 g',   price:25,  mrp:35,  emoji:'🌿', tags:['herb','methi','fenugreek','saag'] },
  { sku:'VF028', barcode:'8901030090445', name:'Orange (Suntala)',            slug:'orange-suntala',              brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 kg',    price:100, mrp:130, emoji:'🍊', tags:['fruit','orange','suntala'] },
  { sku:'VF029', barcode:'8901030090446', name:'Corn (Makai)',                slug:'corn-makai',                  brand:'Local Farm',       category:'Vegetables & Fruits', unit:'3 pcs',   price:30,  mrp:40,  emoji:'🌽', tags:['corn','makai','vegetable'] },
  { sku:'VF030', barcode:'8901030090447', name:'Broccoli',                    slug:'broccoli',                    brand:'Local Farm',       category:'Vegetables & Fruits', unit:'1 pc',    price:70,  mrp:90,  emoji:'🥦', tags:['vegetable','broccoli','healthy'] },

  // ── DAIRY & EGGS ─────────────────────────────────────────────────
  { sku:'DE001', barcode:'8901030090500', name:'Sujal Full Cream Milk 1L',   slug:'sujal-full-cream-milk',       brand:'Sujal',            category:'Dairy & Eggs',        unit:'1 L',     price:95,  mrp:100, emoji:'🥛', tags:['dairy','milk','sujal','dudh'] },
  { sku:'DE002', barcode:'8901030090501', name:'DDC Standard Milk 500ml',    slug:'ddc-standard-milk-500ml',     brand:'DDC',              category:'Dairy & Eggs',        unit:'500 ml',  price:49,  mrp:55,  emoji:'🥛',
    images: I('https://dealayo.com/media/catalog/product/d/d/ddc-milk-1.png'),
    tags:['dairy','milk','ddc','dudh','nepal'] },
  { sku:'DE003', barcode:'8901030090502', name:'DDC Kanchan Cheese 200g',    slug:'ddc-kanchan-cheese-200g',     brand:'DDC',              category:'Dairy & Eggs',        unit:'200 g',   price:330, mrp:380, emoji:'🧀',
    images: I('https://aafnaipasal.com/uploads/product/images/2/9/u/medium-gce024.jpg'),
    tags:['dairy','cheese','ddc','kanchan','nepal'] },
  { sku:'DE004', barcode:'8901030090503', name:'DDC Butter 250g',            slug:'ddc-butter-250g',             brand:'DDC',              category:'Dairy & Eggs',        unit:'250 g',   price:330, mrp:370, emoji:'🧈',
    images: I('https://aafnaipasal.com/uploads/product/images/n/h/6/medium-20180305104418_1024x1024.jpg'),
    tags:['dairy','butter','ddc','nepal'] },
  { sku:'DE005', barcode:'8901030090504', name:'DDC Fresh Paneer 200g',      slug:'ddc-fresh-paneer-200g',       brand:'DDC',              category:'Dairy & Eggs',        unit:'200 g',   price:160, mrp:185, emoji:'🧀',
    images: I('https://www.wholesalepasalplus.com/uploads/product/HIMALI_FRESH_PANEER_200GM.png'),
    tags:['dairy','paneer','ddc','fresh'] },
  { sku:'DE006', barcode:'8901030090505', name:'DDC Dahi (Curd) 400g',       slug:'ddc-dahi-400g',               brand:'DDC',              category:'Dairy & Eggs',        unit:'400 g',   price:85,  mrp:95,  emoji:'🫙', tags:['dairy','dahi','ddc','curd','yogurt'] },
  { sku:'DE007', barcode:'8901030090506', name:'Juju Dhau (Bhaktapur Curd)', slug:'juju-dhau',                   brand:'Bhaktapur Dairy',  category:'Dairy & Eggs',        unit:'250 g',   price:70,  mrp:80,  emoji:'🍮', tags:['dairy','juju dhau','bhaktapur','traditional','dahi'] },
  { sku:'DE008', barcode:'8901030090507', name:'Farm Fresh Eggs',            slug:'farm-fresh-eggs-12',          brand:'Farm Fresh',       category:'Dairy & Eggs',        unit:'12 pcs',  price:195, mrp:210, emoji:'🥚', tags:['eggs','anda','protein'] },
  { sku:'DE009', barcode:'8901030090508', name:'Patanjali Cow Ghee 1L',      slug:'patanjali-cow-ghee-1l',       brand:'Patanjali',        category:'Dairy & Eggs',        unit:'1 L',     price:850, mrp:950, emoji:'🫙',
    images: I('https://img.drz.lazcdn.com/g/kf/Sdbe7b26f3e27457c99bf114b18c9ccdeZ.jpg_720x720q80.jpg'),
    tags:['dairy','ghee','patanjali','cow ghee'] },
  { sku:'DE010', barcode:'8901030090509', name:'Amul Butter 100g',           slug:'amul-butter-100g',            brand:'Amul',             category:'Dairy & Eggs',        unit:'100 g',   price:58,  mrp:65,  emoji:'🧈', tags:['dairy','butter','amul'] },
  { sku:'DE011', barcode:'8901030090510', name:'Himalayan Fresh Dahi 400g',  slug:'himalayan-dahi-400g',         brand:'Himalayan',        category:'Dairy & Eggs',        unit:'400 g',   price:80,  mrp:90,  emoji:'🫙', tags:['dairy','dahi','yogurt','himalayan'] },
  { sku:'DE012', barcode:'8901030090511', name:'Chhurpi (Dried Yak Cheese)', slug:'chhurpi-dried-yak-cheese',    brand:'Ilame',            category:'Dairy & Eggs',        unit:'200 g',   price:350, mrp:420, emoji:'🧀',
    images: I('https://img.drz.lazcdn.com/static/np/p/a73d9e2fa29f39629625d3457673e78c.jpg_720x720q80.jpg'),
    tags:['cheese','chhurpi','yak','traditional','himalayan','nepali'] },
  { sku:'DE013', barcode:'8901030090512', name:'Sujal Dahi 400g',            slug:'sujal-dahi-400g',             brand:'Sujal',            category:'Dairy & Eggs',        unit:'400 g',   price:75,  mrp:85,  emoji:'🫙', tags:['dairy','dahi','sujal','curd'] },
  { sku:'DE014', barcode:'8901030090513', name:'Aaditya Ghee 500ml',         slug:'aaditya-ghee-500ml',          brand:'Aaditya',          category:'Dairy & Eggs',        unit:'500 ml',  price:520, mrp:580, emoji:'🫙', tags:['ghee','dairy','aaditya'] },
  { sku:'DE015', barcode:'8901030090514', name:'Kwality Walls Vanilla Ice Cream', slug:'kwality-vanilla-ice-cream', brand:'Kwality Walls', category:'Dairy & Eggs',        unit:'750 ml',  price:195, mrp:225, emoji:'🍦', tags:['ice cream','vanilla','kwality'] },

  // ── STAPLES & GRAINS ─────────────────────────────────────────────
  { sku:'SG001', barcode:'8901030090600', name:'Basmati Rice 5kg',            slug:'basmati-rice-5kg',            brand:'Aashirvaad',       category:'Staples & Grains',    unit:'5 kg',    price:650, mrp:750, emoji:'🌾', tags:['rice','basmati','chamal'] },
  { sku:'SG002', barcode:'8901030090601', name:'Local Rice (Jhinuwa) 5kg',    slug:'local-rice-jhinuwa-5kg',      brand:'Local',            category:'Staples & Grains',    unit:'5 kg',    price:450, mrp:520, emoji:'🍚', tags:['rice','local','chamal','jhinuwa'] },
  { sku:'SG003', barcode:'8901030090602', name:'Ilam Red Rice 2kg',           slug:'ilam-red-rice-2kg',           brand:'Organic Nepal',    category:'Staples & Grains',    unit:'2 kg',    price:380, mrp:450, emoji:'🌾', tags:['rice','ilam','red rice','organic','nepali'] },
  { sku:'SG004', barcode:'8901030090603', name:'Arhar Dal 1kg',               slug:'arhar-dal-1kg',               brand:'Tata Sampann',     category:'Staples & Grains',    unit:'1 kg',    price:145, mrp:165, emoji:'🫘', tags:['dal','lentil','arhar'] },
  { sku:'SG005', barcode:'8901030090604', name:'Masoor Dal 1kg',              slug:'masoor-dal-1kg',              brand:'Local',            category:'Staples & Grains',    unit:'1 kg',    price:120, mrp:140, emoji:'🫘', tags:['dal','masoor','lentil','musuro'] },
  { sku:'SG006', barcode:'8901030090605', name:'Moong Dal 500g',              slug:'moong-dal-500g',              brand:'Tata Sampann',     category:'Staples & Grains',    unit:'500 g',   price:85,  mrp:98,  emoji:'🫘', tags:['dal','moong','green lentil'] },
  { sku:'SG007', barcode:'8901030090606', name:'Mas Dal (Black Lentil) 500g', slug:'mas-dal-black-lentil-500g',   brand:'Local',            category:'Staples & Grains',    unit:'500 g',   price:110, mrp:130, emoji:'🫘', tags:['dal','mas dal','black lentil','mash'] },
  { sku:'SG008', barcode:'8901030090607', name:'Chana Dal 500g',              slug:'chana-dal-500g',              brand:'Tata Sampann',     category:'Staples & Grains',    unit:'500 g',   price:90,  mrp:105, emoji:'🫘', tags:['dal','chana','chickpea lentil'] },
  { sku:'SG009', barcode:'8901030090608', name:'Rajma (Kidney Beans) 500g',   slug:'rajma-kidney-beans-500g',     brand:'Local',            category:'Staples & Grains',    unit:'500 g',   price:120, mrp:140, emoji:'🫘', tags:['rajma','kidney beans','beans'] },
  { sku:'SG010', barcode:'8901030090609', name:'Kwati Mix (9 Beans) 500g',    slug:'kwati-mix-500g',              brand:'Local',            category:'Staples & Grains',    unit:'500 g',   price:95,  mrp:115, emoji:'🫘', tags:['kwati','mixed beans','nepali','traditional'] },
  { sku:'SG011', barcode:'8901030090610', name:'Atta Wheat Flour 5kg',        slug:'atta-wheat-flour-5kg',        brand:'Aashirvaad',       category:'Staples & Grains',    unit:'5 kg',    price:285, mrp:325, emoji:'🌾', tags:['flour','atta','wheat','pitho'] },
  { sku:'SG012', barcode:'8901030090611', name:'Maida (Refined Flour) 1kg',   slug:'maida-refined-flour-1kg',     brand:'Local',            category:'Staples & Grains',    unit:'1 kg',    price:70,  mrp:85,  emoji:'🌾', tags:['flour','maida','refined'] },
  { sku:'SG013', barcode:'8901030090612', name:'Kodo ko Pitho (Millet Flour) 1kg', slug:'kodo-ko-pitho-millet-flour', brand:'Lekali',       category:'Staples & Grains',    unit:'1 kg',    price:130, mrp:155, emoji:'🌾',
    images: I('https://img.drz.lazcdn.com/static/np/p/ea66c004d1ecc5145b28c6b0a69a58e5.jpg_720x720q80.jpg'),
    tags:['flour','kodo','millet','pitho','nepali','traditional','dhido'] },
  { sku:'SG014', barcode:'8901030090613', name:'Sel Roti ko Pitho (Rice Flour) 1kg', slug:'sel-roti-ko-pitho-1kg',brand:'Local',            category:'Staples & Grains',    unit:'1 kg',    price:120, mrp:140, emoji:'🍚',
    images: I('https://img.drz.lazcdn.com/static/np/p/0e7a9143518fe75238a279daee3b194e.jpg_720x720q80.jpg'),
    tags:['flour','rice flour','sel roti','pitho','nepali'] },
  { sku:'SG015', barcode:'8901030090614', name:'Chura (Beaten Rice) 1kg',     slug:'chura-beaten-rice-1kg',       brand:'Local',            category:'Staples & Grains',    unit:'1 kg',    price:85,  mrp:100, emoji:'🍚', tags:['chura','beaten rice','poha','baji'] },
  { sku:'SG016', barcode:'8901030090615', name:'Mustard Oil 1L (Tori Tel)',    slug:'mustard-oil-tori-tel-1l',     brand:'Dhara',            category:'Staples & Grains',    unit:'1 L',     price:195, mrp:225, emoji:'🫙', tags:['oil','mustard','tori tel'] },
  { sku:'SG017', barcode:'8901030090616', name:'Sunflower Oil 1L',            slug:'sunflower-oil-1l',            brand:'Fortune',          category:'Staples & Grains',    unit:'1 L',     price:185, mrp:215, emoji:'🫙', tags:['oil','sunflower','cooking oil'] },
  { sku:'SG018', barcode:'8901030090617', name:'Soybean Oil 1L',              slug:'soybean-oil-1l',              brand:'Dhara',            category:'Staples & Grains',    unit:'1 L',     price:175, mrp:200, emoji:'🫙', tags:['oil','soybean','cooking oil'] },
  { sku:'SG019', barcode:'8901030090618', name:'Tata Salt 1kg',               slug:'tata-salt-1kg',               brand:'Tata',             category:'Staples & Grains',    unit:'1 kg',    price:25,  mrp:28,  emoji:'🧂', tags:['salt','nun'] },
  { sku:'SG020', barcode:'8901030090619', name:'Sugar (Chini) 1kg',           slug:'sugar-chini-1kg',             brand:'Local',            category:'Staples & Grains',    unit:'1 kg',    price:80,  mrp:90,  emoji:'🍬', tags:['sugar','chini','sweet'] },
  { sku:'SG021', barcode:'8901030090620', name:'Timur Dana (Nepali Pepper) 50g', slug:'timur-dana-50g',           brand:'Local',            category:'Staples & Grains',    unit:'50 g',    price:80,  mrp:100, emoji:'🌶️',
    images: I('https://img.drz.lazcdn.com/g/kf/Se6ea98b97c3b4fa4bcecc02160cb9f8bk.jpg_720x720q80.jpg'),
    tags:['spice','timur','sichuan pepper','nepali','timbur'] },
  { sku:'SG022', barcode:'8901030090621', name:'Jimbu (Himalayan Herb) 50g',  slug:'jimbu-himalayan-herb-50g',    brand:'Kirana',           category:'Staples & Grains',    unit:'50 g',    price:150, mrp:180, emoji:'🌿',
    images: I('https://img.drz.lazcdn.com/static/np/p/ac799cf6224e6a10463c60edfb67aeed.jpg_720x720q80.jpg'),
    tags:['herb','jimbu','dried','nepali','himalayan','spice'] },
  { sku:'SG023', barcode:'8901030090622', name:'Turmeric Powder 100g',        slug:'turmeric-powder-100g',        brand:'Himalayan Chef',   category:'Staples & Grains',    unit:'100 g',   price:55,  mrp:70,  emoji:'🟡', tags:['spice','turmeric','besar','haldi'] },
  { sku:'SG024', barcode:'8901030090623', name:'Coriander Powder 100g',       slug:'coriander-powder-100g',       brand:'Himalayan Chef',   category:'Staples & Grains',    unit:'100 g',   price:50,  mrp:65,  emoji:'🌿', tags:['spice','coriander','dhaniya'] },
  { sku:'SG025', barcode:'8901030090624', name:'Cumin Seeds (Jeera) 100g',    slug:'cumin-seeds-jeera-100g',      brand:'Himalayan Chef',   category:'Staples & Grains',    unit:'100 g',   price:60,  mrp:75,  emoji:'🌿', tags:['spice','cumin','jeera'] },
  { sku:'SG026', barcode:'8901030090625', name:'Red Chilli Powder 100g',      slug:'red-chilli-powder-100g',      brand:'Himalayan Chef',   category:'Staples & Grains',    unit:'100 g',   price:65,  mrp:80,  emoji:'🌶️', tags:['spice','chilli powder','khursani'] },
  { sku:'SG027', barcode:'8901030090626', name:'Garam Masala 50g',            slug:'garam-masala-50g',            brand:'Everest',          category:'Staples & Grains',    unit:'50 g',    price:75,  mrp:90,  emoji:'🫙', tags:['spice','garam masala','masala'] },
  { sku:'SG028', barcode:'8901030090627', name:'Bhatmas (Soybeans) 500g',     slug:'bhatmas-soybeans-500g',       brand:'Local',            category:'Staples & Grains',    unit:'500 g',   price:75,  mrp:90,  emoji:'🫘', tags:['soybean','bhatmas','protein','nepali'] },
  { sku:'SG029', barcode:'8901030090628', name:'Organic Mustard Seeds 200g',  slug:'organic-mustard-seeds-200g',  brand:'Organic Nepal',    category:'Staples & Grains',    unit:'200 g',   price:65,  mrp:80,  emoji:'🌾', tags:['spice','mustard seed','tori','sarson'] },
  { sku:'SG030', barcode:'8901030090629', name:'Black Sesame Seeds 200g',     slug:'black-sesame-seeds-200g',     brand:'Local',            category:'Staples & Grains',    unit:'200 g',   price:70,  mrp:85,  emoji:'🌾', tags:['sesame','til','seeds'] },

  // ── SNACKS & BEVERAGES ───────────────────────────────────────────
  { sku:'SB001', barcode:'8901030090700', name:'Wai Wai Chicken Noodles 75g', slug:'wai-wai-chicken-75g',         brand:'Wai Wai',          category:'Snacks & Beverages',  unit:'75 g',    price:25,  mrp:30,  emoji:'🍜',
    images: I('https://waiwai.com.np/wp-content/uploads/2023/05/Wai-Wai-Chicken-1-1.png'),
    tags:['noodles','waiwai','chicken','instant','snack'] },
  { sku:'SB002', barcode:'8901030090701', name:'Wai Wai Veg Noodles 75g',     slug:'wai-wai-veg-75g',             brand:'Wai Wai',          category:'Snacks & Beverages',  unit:'75 g',    price:20,  mrp:25,  emoji:'🍜',
    images: I('https://waiwai.com.np/wp-content/uploads/2023/05/Wai-Wai-Veg.png'),
    tags:['noodles','waiwai','veg','instant','snack'] },
  { sku:'SB003', barcode:'8901030090702', name:'Wai Wai Masala Noodles 75g',  slug:'wai-wai-masala-75g',          brand:'Wai Wai',          category:'Snacks & Beverages',  unit:'75 g',    price:20,  mrp:25,  emoji:'🍜', tags:['noodles','waiwai','masala','instant'] },
  { sku:'SB004', barcode:'8901030090703', name:'Wai Wai Xtra Chicken 90g',    slug:'wai-wai-xtra-chicken-90g',    brand:'Wai Wai',          category:'Snacks & Beverages',  unit:'90 g',    price:30,  mrp:35,  emoji:'🍜', tags:['noodles','waiwai','xtra','chicken'] },
  { sku:'SB005', barcode:'8901030090704', name:'Rara Instant Noodles Veg 75g',slug:'rara-noodles-veg-75g',        brand:'Rara',             category:'Snacks & Beverages',  unit:'75 g',    price:20,  mrp:25,  emoji:'🍜',
    images: I('https://img.drz.lazcdn.com/g/kf/Sb35880fc83714d51abcd37f2c62babafA.jpg_720x720q80.jpg'),
    tags:['noodles','rara','instant','veg'] },
  { sku:'SB006', barcode:'8901030090705', name:'Mayos Chicken Noodles 75g',   slug:'mayos-chicken-noodles-75g',   brand:'Himalayan Snax',   category:'Snacks & Beverages',  unit:'75 g',    price:20,  mrp:25,  emoji:'🍜', tags:['noodles','mayos','chicken','instant'] },
  { sku:'SB007', barcode:'8901030090706', name:'Chow Chow Noodles 75g',       slug:'chow-chow-noodles-75g',       brand:'Chow Chow',        category:'Snacks & Beverages',  unit:'75 g',    price:18,  mrp:22,  emoji:'🍜', tags:['noodles','chow chow','instant'] },
  { sku:'SB008', barcode:'8901030090707', name:'Nebico Glucose Biscuit 150g', slug:'nebico-glucose-biscuit-150g', brand:'Nebico',           category:'Snacks & Beverages',  unit:'150 g',   price:35,  mrp:40,  emoji:'🍪',
    images: I('https://wholesalepasalplus.com/uploads/product/NEBICO_GLUCOSE_25+15GM.jpg.png'),
    tags:['biscuit','nebico','glucose','snack','nepali'] },
  { sku:'SB009', barcode:'8901030090708', name:'Nebico Digestive Biscuit 90g',slug:'nebico-digestive-90g',        brand:'Nebico',           category:'Snacks & Beverages',  unit:'90 g',    price:45,  mrp:55,  emoji:'🍪',
    images: I('https://img.drz.lazcdn.com/static/np/p/c1d6032b9aa255bb0888f1ec30434de0.jpg_720x720q80.jpg'),
    tags:['biscuit','nebico','digestive','snack'] },
  { sku:'SB010', barcode:'8901030090709', name:'Pashupati Glucose Biscuit',   slug:'pashupati-glucose-biscuit',   brand:'Pashupati',        category:'Snacks & Beverages',  unit:'150 g',   price:30,  mrp:38,  emoji:'🍪', tags:['biscuit','pashupati','glucose','nepali'] },
  { sku:'SB011', barcode:'8901030090710', name:'Titaura Lapsi Candy 100g',    slug:'titaura-lapsi-candy-100g',    brand:'Local',            category:'Snacks & Beverages',  unit:'100 g',   price:60,  mrp:75,  emoji:'🍬',
    images: I('https://img.drz.lazcdn.com/g/kf/S982308df575d42b18ab07deea07c594cv.jpg_720x720q80.jpg'),
    tags:['titaura','lapsi','candy','nepali','sour','traditional'] },
  { sku:'SB012', barcode:'8901030090711', name:'Lapsi Achar (Hog Plum Pickle)',slug:'lapsi-achar',                brand:'Ghar Ko Achar',    category:'Snacks & Beverages',  unit:'200 g',   price:95,  mrp:120, emoji:'🫙', tags:['lapsi','achar','pickle','nepali','hog plum'] },
  { sku:'SB013', barcode:'8901030090712', name:'Aloo Farfar 100g',            slug:'aloo-farfar-100g',            brand:'CG Foods',         category:'Snacks & Beverages',  unit:'100 g',   price:40,  mrp:50,  emoji:'🥔', tags:['snack','farfar','aloo','chips','nepali'] },
  { sku:'SB014', barcode:'8901030090713', name:"Lay's Classic Chips 70g",     slug:'lays-classic-chips-70g',      brand:"Lay's",            category:'Snacks & Beverages',  unit:'70 g',    price:35,  mrp:40,  emoji:'🥔', tags:['chips','lays','snack'] },
  { sku:'SB015', barcode:'8901030090714', name:'Kurkure Masala Munch 90g',    slug:'kurkure-masala-munch-90g',    brand:'Kurkure',          category:'Snacks & Beverages',  unit:'90 g',    price:30,  mrp:35,  emoji:'🌽', tags:['kurkure','snack','masala','puffed'] },
  { sku:'SB016', barcode:'8901030090715', name:'Oreo Chocolate Biscuit 120g', slug:'oreo-chocolate-120g',         brand:'Oreo',             category:'Snacks & Beverages',  unit:'120 g',   price:75,  mrp:85,  emoji:'🍪', tags:['biscuit','oreo','chocolate','cookie'] },
  { sku:'SB017', barcode:'8901030090716', name:'Britannia Marie Gold 200g',   slug:'britannia-marie-gold-200g',   brand:'Britannia',        category:'Snacks & Beverages',  unit:'200 g',   price:40,  mrp:50,  emoji:'🍪', tags:['biscuit','marie','britannia'] },
  { sku:'SB018', barcode:'8901030090717', name:'Coca-Cola 1.5L',              slug:'coca-cola-1-5l',              brand:'Coca-Cola',        category:'Snacks & Beverages',  unit:'1.5 L',   price:115, mrp:130, emoji:'🥤', tags:['cola','cold drink','soda','beverage'] },
  { sku:'SB019', barcode:'8901030090718', name:'Pepsi 2L',                    slug:'pepsi-2l',                    brand:'Pepsi',            category:'Snacks & Beverages',  unit:'2 L',     price:120, mrp:140, emoji:'🥤', tags:['pepsi','cold drink','soda'] },
  { sku:'SB020', barcode:'8901030090719', name:'Sprite 2L',                   slug:'sprite-2l',                   brand:'Sprite',           category:'Snacks & Beverages',  unit:'2 L',     price:120, mrp:140, emoji:'🥤', tags:['sprite','cold drink','soda','lemon'] },
  { sku:'SB021', barcode:'8901030090720', name:'7UP 1.5L',                    slug:'7up-1-5l',                    brand:'7UP',              category:'Snacks & Beverages',  unit:'1.5 L',   price:110, mrp:130, emoji:'🥤', tags:['7up','cold drink','soda'] },
  { sku:'SB022', barcode:'8901030090721', name:'Mountain Dew 600ml',          slug:'mountain-dew-600ml',          brand:'Mountain Dew',     category:'Snacks & Beverages',  unit:'600 ml',  price:65,  mrp:75,  emoji:'🥤', tags:['mountain dew','cold drink','soda'] },
  { sku:'SB023', barcode:'8901030090722', name:'Sujal Mineral Water 1L',      slug:'sujal-mineral-water-1l',      brand:'Sujal',            category:'Snacks & Beverages',  unit:'1 L',     price:25,  mrp:30,  emoji:'💧',
    images: I('https://img.drz.lazcdn.com/static/np/p/8f2f018a01567e20128a60ddc5c501d8.jpg_720x720q80.jpg'),
    tags:['water','sujal','mineral','pani'] },
  { sku:'SB024', barcode:'8901030090723', name:'Himalayan Spring Water 500ml',slug:'himalayan-spring-water-500ml',brand:'Himalayan',        category:'Snacks & Beverages',  unit:'500 ml',  price:30,  mrp:38,  emoji:'💧', tags:['water','himalayan','spring water','pani'] },
  { sku:'SB025', barcode:'8901030090724', name:'Real Fruit Juice Mango 1L',   slug:'real-fruit-juice-mango-1l',   brand:'Real',             category:'Snacks & Beverages',  unit:'1 L',     price:105, mrp:125, emoji:'🧃', tags:['juice','real','mango','beverage'] },
  { sku:'SB026', barcode:'8901030090725', name:'Frooti Mango Drink 200ml',    slug:'frooti-mango-200ml',          brand:'Frooti',           category:'Snacks & Beverages',  unit:'200 ml',  price:20,  mrp:25,  emoji:'🧃', tags:['juice','frooti','mango','drink'] },
  { sku:'SB027', barcode:'8901030090726', name:'Maaza Mango 250ml',           slug:'maaza-mango-250ml',           brand:'Maaza',            category:'Snacks & Beverages',  unit:'250 ml',  price:30,  mrp:38,  emoji:'🧃', tags:['juice','maaza','mango'] },
  { sku:'SB028', barcode:'8901030090727', name:'Tata Tea Premium 250g',       slug:'tata-tea-premium-250g',       brand:'Tata Tea',         category:'Snacks & Beverages',  unit:'250 g',   price:155, mrp:175, emoji:'🍵', tags:['tea','chai','tata','beverage'] },
  { sku:'SB029', barcode:'8901030090728', name:'Ilam Tea 100g',               slug:'ilam-tea-100g',               brand:'Ilam Tea',         category:'Snacks & Beverages',  unit:'100 g',   price:220, mrp:260, emoji:'🍵', tags:['tea','ilam','nepali','premium','chai'] },
  { sku:'SB030', barcode:'8901030090729', name:'Nescafé Classic 50g',         slug:'nescafe-classic-50g',         brand:'Nescafé',          category:'Snacks & Beverages',  unit:'50 g',    price:195, mrp:225, emoji:'☕', tags:['coffee','nescafe','instant'] },
  { sku:'SB031', barcode:'8901030090730', name:'Horlicks 500g',               slug:'horlicks-500g',               brand:'Horlicks',         category:'Snacks & Beverages',  unit:'500 g',   price:420, mrp:480, emoji:'☕', tags:['horlicks','malt drink','health drink'] },
  { sku:'SB032', barcode:'8901030090731', name:'Bournvita 500g',              slug:'bournvita-500g',              brand:'Bournvita',        category:'Snacks & Beverages',  unit:'500 g',   price:380, mrp:430, emoji:'☕', tags:['bournvita','chocolate','health drink'] },
  { sku:'SB033', barcode:'8901030090732', name:'Gorkha Beer 650ml',           slug:'gorkha-beer-650ml',           brand:'Gorkha Brewery',   category:'Snacks & Beverages',  unit:'650 ml',  price:280, mrp:320, emoji:'🍺',
    images: I('https://img.drz.lazcdn.com/static/np/p/21bfe9039a6301ceb6015124da79170d.jpg_720x720q80.jpg'),
    tags:['beer','gorkha','alcohol','nepali','brewery'] },
  { sku:'SB034', barcode:'8901030090733', name:'CG Corn Flakes 200g',         slug:'cg-corn-flakes-200g',         brand:'CG Foods',         category:'Snacks & Beverages',  unit:'200 g',   price:180, mrp:210, emoji:'🌽', tags:['corn flakes','cereal','cg','breakfast'] },
  { sku:'SB035', barcode:'8901030090734', name:'Wai Wai Quick Prawn 75g',     slug:'wai-wai-prawn-75g',           brand:'Wai Wai',          category:'Snacks & Beverages',  unit:'75 g',    price:25,  mrp:30,  emoji:'🍤', tags:['noodles','waiwai','prawn','seafood'] },

  // ── PERSONAL CARE ────────────────────────────────────────────────
  { sku:'PC001', barcode:'8901030090800', name:'Lifebuoy Soap 100g',          slug:'lifebuoy-soap-100g',          brand:'Lifebuoy',         category:'Personal Care',       unit:'100 g',   price:35,  mrp:42,  emoji:'🧼', tags:['soap','lifebuoy','hygiene','sabun'] },
  { sku:'PC002', barcode:'8901030090801', name:'Dove Soap 75g',               slug:'dove-soap-75g',               brand:'Dove',             category:'Personal Care',       unit:'75 g',    price:65,  mrp:78,  emoji:'🧼', tags:['soap','dove','beauty'] },
  { sku:'PC003', barcode:'8901030090802', name:'Dettol Original Soap 75g',    slug:'dettol-original-soap-75g',    brand:'Dettol',           category:'Personal Care',       unit:'75 g',    price:55,  mrp:65,  emoji:'🧼', tags:['soap','dettol','antibacterial'] },
  { sku:'PC004', barcode:'8901030090803', name:'Colgate MaxFresh 150g',       slug:'colgate-maxfresh-150g',       brand:'Colgate',          category:'Personal Care',       unit:'150 g',   price:115, mrp:135, emoji:'🦷', tags:['toothpaste','colgate','dental'] },
  { sku:'PC005', barcode:'8901030090804', name:'Oral-B Toothbrush Soft',      slug:'oral-b-toothbrush-soft',      brand:'Oral-B',           category:'Personal Care',       unit:'1 pc',    price:85,  mrp:100, emoji:'🪥', tags:['toothbrush','oral-b','dental'] },
  { sku:'PC006', barcode:'8901030090805', name:'Head & Shoulders Shampoo 340ml', slug:'head-shoulders-shampoo-340ml', brand:'H&S',           category:'Personal Care',       unit:'340 ml',  price:395, mrp:450, emoji:'🧴', tags:['shampoo','head shoulders','dandruff'] },
  { sku:'PC007', barcode:'8901030090806', name:'Pantene Shampoo 340ml',       slug:'pantene-shampoo-340ml',       brand:'Pantene',          category:'Personal Care',       unit:'340 ml',  price:345, mrp:395, emoji:'🧴', tags:['shampoo','pantene','hair care'] },
  { sku:'PC008', barcode:'8901030090807', name:'Dettol Hand Wash 200ml',      slug:'dettol-handwash-200ml',       brand:'Dettol',           category:'Personal Care',       unit:'200 ml',  price:125, mrp:145, emoji:'🧴', tags:['handwash','dettol','hygiene'] },
  { sku:'PC009', barcode:'8901030090808', name:'Parachute Coconut Oil 500ml', slug:'parachute-coconut-oil-500ml', brand:'Parachute',        category:'Personal Care',       unit:'500 ml',  price:195, mrp:225, emoji:'💆', tags:['hair oil','parachute','coconut'] },
  { sku:'PC010', barcode:'8901030090809', name:'Dabur Amla Hair Oil 200ml',   slug:'dabur-amla-hair-oil-200ml',   brand:'Dabur',            category:'Personal Care',       unit:'200 ml',  price:135, mrp:160, emoji:'💆', tags:['hair oil','dabur','amla'] },
  { sku:'PC011', barcode:'8901030090810', name:'Nivea Body Lotion 200ml',     slug:'nivea-body-lotion-200ml',     brand:'Nivea',            category:'Personal Care',       unit:'200 ml',  price:285, mrp:330, emoji:'🧴', tags:['lotion','nivea','skin care','body lotion'] },
  { sku:'PC012', barcode:'8901030090811', name:'Vaseline Petroleum Jelly 50ml', slug:'vaseline-petroleum-jelly-50ml', brand:'Vaseline',     category:'Personal Care',       unit:'50 ml',   price:95,  mrp:115, emoji:'🧴', tags:['vaseline','petroleum jelly','skin'] },
  { sku:'PC013', barcode:'8901030090812', name:'Whisper Ultra Pads 8pcs',     slug:'whisper-ultra-pads-8pcs',     brand:'Whisper',          category:'Personal Care',       unit:'8 pcs',   price:95,  mrp:115, emoji:'🩹', tags:['pads','whisper','hygiene','female'] },
  { sku:'PC014', barcode:'8901030090813', name:'Gillette Mach3 Razor',        slug:'gillette-mach3-razor',        brand:'Gillette',         category:'Personal Care',       unit:'1 pc',    price:285, mrp:330, emoji:'🪒', tags:['razor','gillette','mach3','shaving'] },
  { sku:'PC015', barcode:'8901030090814', name:'Johnson\'s Baby Shampoo 200ml', slug:'johnsons-baby-shampoo-200ml', brand:'Johnson\'s',     category:'Personal Care',       unit:'200 ml',  price:245, mrp:285, emoji:'🧴', tags:['shampoo','johnsons','baby','gentle'] },

  // ── HOUSEHOLD ────────────────────────────────────────────────────
  { sku:'HH001', barcode:'8901030090900', name:'Surf Excel Detergent 1kg',    slug:'surf-excel-detergent-1kg',    brand:'Surf Excel',       category:'Household',           unit:'1 kg',    price:195, mrp:225, emoji:'🫧', tags:['detergent','surf excel','laundry','washing'] },
  { sku:'HH002', barcode:'8901030090901', name:'Ariel Detergent Powder 1kg',  slug:'ariel-detergent-1kg',         brand:'Ariel',            category:'Household',           unit:'1 kg',    price:215, mrp:250, emoji:'🫧', tags:['detergent','ariel','laundry'] },
  { sku:'HH003', barcode:'8901030090902', name:'Vim Dishwash Bar 200g',       slug:'vim-dishwash-bar-200g',       brand:'Vim',              category:'Household',           unit:'200 g',   price:45,  mrp:55,  emoji:'🍽️', tags:['dishwash','vim','cleaning'] },
  { sku:'HH004', barcode:'8901030090903', name:'Pril Dishwash Liquid 500ml',  slug:'pril-dishwash-liquid-500ml',  brand:'Pril',             category:'Household',           unit:'500 ml',  price:120, mrp:140, emoji:'🧽', tags:['dishwash','pril','liquid','cleaning'] },
  { sku:'HH005', barcode:'8901030090904', name:'Harpic Toilet Cleaner 500ml', slug:'harpic-toilet-cleaner-500ml', brand:'Harpic',           category:'Household',           unit:'500 ml',  price:155, mrp:180, emoji:'🚽', tags:['toilet cleaner','harpic','bathroom'] },
  { sku:'HH006', barcode:'8901030090905', name:'Lizol Floor Cleaner 1L',      slug:'lizol-floor-cleaner-1l',      brand:'Lizol',            category:'Household',           unit:'1 L',     price:185, mrp:215, emoji:'🪣', tags:['floor cleaner','lizol','phenyl'] },
  { sku:'HH007', barcode:'8901030090906', name:'Dettol Surface Spray 500ml',  slug:'dettol-surface-spray-500ml',  brand:'Dettol',           category:'Household',           unit:'500 ml',  price:245, mrp:285, emoji:'🧹', tags:['disinfectant','dettol','spray','surface'] },
  { sku:'HH008', barcode:'8901030090907', name:'Good Knight Coil 10pcs',      slug:'good-knight-coil-10pcs',      brand:'Good Knight',      category:'Household',           unit:'10 pcs',  price:55,  mrp:65,  emoji:'🦟', tags:['mosquito coil','good knight','repellent'] },
  { sku:'HH009', barcode:'8901030090908', name:'Mortein Mosquito Spray 425ml',slug:'mortein-mosquito-spray-425ml',brand:'Mortein',          category:'Household',           unit:'425 ml',  price:285, mrp:330, emoji:'🦟', tags:['mosquito spray','mortein','repellent','insect'] },
  { sku:'HH010', barcode:'8901030090909', name:'Comfort Fabric Softener 500ml',slug:'comfort-fabric-softener-500ml',brand:'Comfort',        category:'Household',           unit:'500 ml',  price:135, mrp:160, emoji:'🧺', tags:['fabric softener','comfort','laundry'] },
  { sku:'HH011', barcode:'8901030090910', name:'Scotch-Brite Scrubber 3pcs',  slug:'scotch-brite-scrubber-3pcs',  brand:'Scotch-Brite',     category:'Household',           unit:'3 pcs',   price:75,  mrp:90,  emoji:'🧽', tags:['scrubber','scotch brite','cleaning','kitchen'] },
  { sku:'HH012', barcode:'8901030090911', name:'Garbage Bags 30pcs',          slug:'garbage-bags-30pcs',          brand:'Local',            category:'Household',           unit:'30 pcs',  price:55,  mrp:70,  emoji:'🗑️', tags:['garbage bag','trash','bin liner'] },
  { sku:'HH013', barcode:'8901030090912', name:'Aluminum Foil 10m',           slug:'aluminum-foil-10m',           brand:'Local',            category:'Household',           unit:'10 m',    price:85,  mrp:100, emoji:'✨', tags:['foil','aluminum','kitchen','wrap'] },
  { sku:'HH014', barcode:'8901030090913', name:'Tissue Paper (3 ply) 100pcs', slug:'tissue-paper-3ply-100pcs',    brand:'Kleenex',          category:'Household',           unit:'100 pcs', price:120, mrp:140, emoji:'🧻', tags:['tissue','kleenex','paper'] },

  // ── MEAT & SEAFOOD ───────────────────────────────────────────────
  { sku:'MS001', barcode:'8901030091000', name:'Chicken Breast 500g',         slug:'chicken-breast-500g',         brand:'Fresh',            category:'Meat & Seafood',      unit:'500 g',   price:285, mrp:320, emoji:'🍗', tags:['chicken','kukura','meat','protein'] },
  { sku:'MS002', barcode:'8901030091001', name:'Whole Chicken 1kg',           slug:'whole-chicken-1kg',           brand:'Fresh',            category:'Meat & Seafood',      unit:'1 kg',    price:480, mrp:550, emoji:'🍗', tags:['chicken','whole','kukura','meat'] },
  { sku:'MS003', barcode:'8901030091002', name:'Mutton (Khasi) 500g',         slug:'mutton-khasi-500g',           brand:'Fresh',            category:'Meat & Seafood',      unit:'500 g',   price:480, mrp:550, emoji:'🥩', tags:['mutton','khasi','goat','meat'] },
  { sku:'MS004', barcode:'8901030091003', name:'Buff (Buffalo Meat) 500g',    slug:'buff-buffalo-meat-500g',      brand:'Fresh',            category:'Meat & Seafood',      unit:'500 g',   price:320, mrp:380, emoji:'🥩', tags:['buff','buffalo','meat','nepali'] },
  { sku:'MS005', barcode:'8901030091004', name:'Buff Sukuti 300g',            slug:'buff-sukuti-300g',            brand:'Local',            category:'Meat & Seafood',      unit:'300 g',   price:550, mrp:650, emoji:'🥩',
    images: I('https://img.drz.lazcdn.com/static/np/p/edb855c285dab21db78ccc687468924a.jpg_720x720q80.jpg'),
    tags:['sukuti','dried meat','buff','nepali','traditional'] },
  { sku:'MS006', barcode:'8901030091005', name:'Rohu Fish 1kg',               slug:'rohu-fish-1kg',               brand:'Fresh',            category:'Meat & Seafood',      unit:'1 kg',    price:350, mrp:400, emoji:'🐟', tags:['fish','rohu','macha','seafood'] },
  { sku:'MS007', barcode:'8901030091006', name:'Tilapia Fish 1kg',            slug:'tilapia-fish-1kg',            brand:'Fresh',            category:'Meat & Seafood',      unit:'1 kg',    price:380, mrp:430, emoji:'🐟', tags:['fish','tilapia','macha','freshwater'] },
  { sku:'MS008', barcode:'8901030091007', name:'Dried Fish (Sukeko Macha) 200g', slug:'dried-fish-sukeko-macha',  brand:'Local',            category:'Meat & Seafood',      unit:'200 g',   price:220, mrp:270, emoji:'🐟', tags:['fish','dried','sukeko macha','preserved'] },
  { sku:'MS009', barcode:'8901030091008', name:'Chicken Momo Filling 250g',   slug:'chicken-momo-filling-250g',   brand:'Fresh',            category:'Meat & Seafood',      unit:'250 g',   price:180, mrp:215, emoji:'🥟', tags:['momo','chicken','filling','nepali'] },
  { sku:'MS010', barcode:'8901030091009', name:'Egg (Anda) 12pcs',            slug:'egg-anda-12pcs',              brand:'Farm Fresh',       category:'Meat & Seafood',      unit:'12 pcs',  price:195, mrp:210, emoji:'🥚', tags:['egg','anda','protein','farm fresh'] },

  // ── BAKERY ───────────────────────────────────────────────────────
  { sku:'BK001', barcode:'8901030091100', name:'Modern Sandwich Bread 400g',  slug:'modern-sandwich-bread-400g',  brand:'Modern',           category:'Bakery',              unit:'400 g',   price:55,  mrp:65,  emoji:'🍞', tags:['bread','loaf','sandwich','modern'] },
  { sku:'BK002', barcode:'8901030091101', name:'Maska Bun 6pcs',              slug:'maska-bun-6pcs',              brand:'Local Bakery',     category:'Bakery',              unit:'6 pcs',   price:60,  mrp:75,  emoji:'🍞', tags:['bun','bread roll','bakery','maska'] },
  { sku:'BK003', barcode:'8901030091102', name:'Cake Rusk 200g',              slug:'cake-rusk-200g',              brand:'Britannia',        category:'Bakery',              unit:'200 g',   price:85,  mrp:100, emoji:'🥐', tags:['rusk','toast','britannia'] },
  { sku:'BK004', barcode:'8901030091103', name:'Croissant 2pcs',              slug:'croissant-2pcs',              brand:'Local Bakery',     category:'Bakery',              unit:'2 pcs',   price:80,  mrp:95,  emoji:'🥐', tags:['croissant','pastry','bakery'] },
  { sku:'BK005', barcode:'8901030091104', name:'Sel Roti (Ready-made) 4pcs',  slug:'sel-roti-4pcs',               brand:'Local Bakery',     category:'Bakery',              unit:'4 pcs',   price:80,  mrp:100, emoji:'🍩', tags:['sel roti','nepali','traditional','ring bread'] },
  { sku:'BK006', barcode:'8901030091105', name:'Samosa 4pcs',                 slug:'samosa-4pcs',                 brand:'Local Bakery',     category:'Bakery',              unit:'4 pcs',   price:60,  mrp:75,  emoji:'🥟', tags:['samosa','snack','fried','bakery'] },
  { sku:'BK007', barcode:'8901030091106', name:'Chocolate Muffin 2pcs',       slug:'chocolate-muffin-2pcs',       brand:'Local Bakery',     category:'Bakery',              unit:'2 pcs',   price:70,  mrp:85,  emoji:'🧁', tags:['muffin','chocolate','bakery','sweet'] },
  { sku:'BK008', barcode:'8901030091107', name:'Banana Bread 300g',           slug:'banana-bread-300g',           brand:'Local Bakery',     category:'Bakery',              unit:'300 g',   price:120, mrp:145, emoji:'🍌', tags:['banana bread','bakery','sweet'] },

  // ── FROZEN FOODS ─────────────────────────────────────────────────
  { sku:'FF001', barcode:'8901030091200', name:'Frozen Chicken Momo 20pcs',   slug:'frozen-chicken-momo-20pcs',   brand:'CG Foods',         category:'Frozen Foods',        unit:'20 pcs',  price:280, mrp:320, emoji:'🥟', tags:['momo','frozen','chicken','nepali','dumpling'] },
  { sku:'FF002', barcode:'8901030091201', name:'Frozen Veg Momo 20pcs',       slug:'frozen-veg-momo-20pcs',       brand:'CG Foods',         category:'Frozen Foods',        unit:'20 pcs',  price:240, mrp:275, emoji:'🥟', tags:['momo','frozen','veg','nepali'] },
  { sku:'FF003', barcode:'8901030091202', name:'Frozen French Fries 400g',    slug:'frozen-french-fries-400g',    brand:'McCain',           category:'Frozen Foods',        unit:'400 g',   price:175, mrp:200, emoji:'🍟', tags:['french fries','mccain','frozen'] },
  { sku:'FF004', barcode:'8901030091203', name:'Frozen Green Peas 500g',      slug:'frozen-green-peas-500g',      brand:'Safal',            category:'Frozen Foods',        unit:'500 g',   price:95,  mrp:115, emoji:'🫛', tags:['frozen','peas','safal','vegetable'] },
  { sku:'FF005', barcode:'8901030091204', name:'Frozen Mixed Vegetables 500g',slug:'frozen-mixed-veg-500g',       brand:'Safal',            category:'Frozen Foods',        unit:'500 g',   price:120, mrp:145, emoji:'🥦', tags:['frozen','vegetables','mixed','safal'] },
  { sku:'FF006', barcode:'8901030091205', name:'Chicken Nuggets 300g',        slug:'chicken-nuggets-300g',        brand:'Venton',           category:'Frozen Foods',        unit:'300 g',   price:220, mrp:255, emoji:'🍗', tags:['nuggets','chicken','frozen','kids'] },
  { sku:'FF007', barcode:'8901030091206', name:'Kwality Walls Cornetto 65ml', slug:'kwality-walls-cornetto-65ml', brand:'Kwality Walls',    category:'Frozen Foods',        unit:'65 ml',   price:75,  mrp:90,  emoji:'🍦', tags:['ice cream','cornetto','frozen','kwality'] },
  { sku:'FF008', barcode:'8901030091207', name:'Vanilla Ice Cream 750ml',     slug:'vanilla-ice-cream-750ml',     brand:'Kwality Walls',    category:'Frozen Foods',        unit:'750 ml',  price:195, mrp:225, emoji:'🍦', tags:['ice cream','vanilla','frozen'] },

  // ── BABY & KIDS ──────────────────────────────────────────────────
  { sku:'BB001', barcode:'8901030091300', name:'Pampers Medium Diapers 40pcs',slug:'pampers-medium-40pcs',        brand:'Pampers',          category:'Baby & Kids',         unit:'40 pcs',  price:895, mrp:999, emoji:'👶', tags:['pampers','diapers','baby','nappy'] },
  { sku:'BB002', barcode:'8901030091301', name:'Huggies Newborn Diapers 24pcs',slug:'huggies-newborn-24pcs',      brand:'Huggies',          category:'Baby & Kids',         unit:'24 pcs',  price:680, mrp:775, emoji:'👶', tags:['huggies','diapers','newborn','baby'] },
  { sku:'BB003', barcode:'8901030091302', name:'Nestlé Cerelac Stage 1 300g', slug:'nestle-cerelac-stage-1-300g', brand:'Nestlé',           category:'Baby & Kids',         unit:'300 g',   price:395, mrp:450, emoji:'🍼', tags:['cerelac','baby food','infant','nestle'] },
  { sku:'BB004', barcode:'8901030091303', name:'Nestlé Lactogen 1 Formula 400g', slug:'nestle-lactogen-1-400g',   brand:'Nestlé',           category:'Baby & Kids',         unit:'400 g',   price:750, mrp:860, emoji:'🍼', tags:['formula','lactogen','infant','nestle'] },
  { sku:'BB005', barcode:'8901030091304', name:'Johnson\'s Baby Shampoo 200ml', slug:'johnsons-baby-shampoo-200ml-bk', brand:'Johnson\'s',   category:'Baby & Kids',         unit:'200 ml',  price:245, mrp:285, emoji:'🧴', tags:['shampoo','johnsons','baby','gentle'] },
  { sku:'BB006', barcode:'8901030091305', name:'Johnson\'s Baby Powder 200g',  slug:'johnsons-baby-powder-200g',  brand:'Johnson\'s',       category:'Baby & Kids',         unit:'200 g',   price:185, mrp:215, emoji:'🫙', tags:['powder','johnsons','baby','talc'] },
  { sku:'BB007', barcode:'8901030091306', name:'PediaSure Vanilla 400g',       slug:'pediasure-vanilla-400g',      brand:'PediaSure',        category:'Baby & Kids',         unit:'400 g',   price:850, mrp:975, emoji:'🍼', tags:['pediasure','nutrition','kids','growth'] },
  { sku:'BB008', barcode:'8901030091307', name:'Kid\'s Juice Box 200ml',       slug:'kids-juice-box-200ml',        brand:'Real',             category:'Baby & Kids',         unit:'200 ml',  price:35,  mrp:42,  emoji:'🧃', tags:['juice','kids','box','real'] },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  // eslint-disable-next-line no-console
  console.log('✅ Connected to MongoDB');

  await Promise.all([
    Store.deleteMany({}),
    Product.deleteMany({}),
    Inventory.deleteMany({}),
    User.deleteMany({ role: { $in: ['cashier', 'manager', 'admin'] } }),
  ]);
  // eslint-disable-next-line no-console
  console.log('🗑️  Cleared existing data');

  const stores = await Store.insertMany(STORES);
  // eslint-disable-next-line no-console
  console.log(`🏪 Inserted ${stores.length} stores`);
  stores.forEach((s) => {
    const icon = s.status === 'active' ? '✅' : s.status === 'maintenance' ? '🔧' : '❌';
    // eslint-disable-next-line no-console
    console.log(`   ${icon} ${s.name} (${s.city}) — ${s.status}`);
  });

  const products = await Product.insertMany(PRODUCTS);
  // eslint-disable-next-line no-console
  console.log(`\n📦 Inserted ${products.length} products`);

  // Only active stores get full inventory; maintenance stores get reduced stock
  const inventoryDocs = [];
  for (const store of stores) {
    for (const product of products) {
      const base = store.status === 'active' ? 150 : 20;
      const onHand = Math.floor(Math.random() * base) + (store.status === 'active' ? 20 : 0);
      inventoryDocs.push({ productId: product._id, storeId: store._id, onHand, reserved: 0, reorderLevel: 10 });
    }
  }
  await Inventory.insertMany(inventoryDocs);
  // eslint-disable-next-line no-console
  console.log(`📊 Inserted ${inventoryDocs.length} inventory records`);

  // ── Demo Employee Accounts ────────────────────────────────────────
  const naxal   = stores.find((s) => s.code === 'NAXAL');
  const itahari = stores.find((s) => s.code === 'ITAHARI');
  const pokhara = stores.find((s) => s.code === 'TALCHOWK');
  const birgunj = stores.find((s) => s.code === 'BIRGUNJ');

  const DEMO_EMPLOYEES = [
    // Super admin — no store
    { name: 'Admin User',          email: 'admin@bbsm.com',       password: 'Admin@123',    role: 'admin',   storeId: null },
    // Managers
    { name: 'Hari Prasad (Naxal)', email: 'manager.naxal@bbsm.com',   password: 'Manager@123', role: 'manager', storeId: naxal?._id },
    { name: 'Sita KC (Itahari)',   email: 'manager.itahari@bbsm.com', password: 'Manager@123', role: 'manager', storeId: itahari?._id },
    { name: 'Ram Thapa (Pokhara)', email: 'manager.pokhara@bbsm.com', password: 'Manager@123', role: 'manager', storeId: pokhara?._id },
    { name: 'Gita Rai (Birgunj)',  email: 'manager.birgunj@bbsm.com', password: 'Manager@123', role: 'manager', storeId: birgunj?._id },
    // Cashiers
    { name: 'Bikash (Itahari)',    email: 'cashier1.itahari@bbsm.com', password: 'Cashier@123', role: 'cashier', storeId: itahari?._id },
    { name: 'Anita (Itahari)',     email: 'cashier2.itahari@bbsm.com', password: 'Cashier@123', role: 'cashier', storeId: itahari?._id },
    { name: 'Rohan (Pokhara)',     email: 'cashier.pokhara@bbsm.com',  password: 'Cashier@123', role: 'cashier', storeId: pokhara?._id },
  ];

  const employeeDocs = await Promise.all(
    DEMO_EMPLOYEES.map(async ({ password, ...rest }) => ({
      ...rest,
      passwordHash: await User.hashPassword(password),
    })),
  );
  await User.insertMany(employeeDocs);
  // eslint-disable-next-line no-console
  console.log('\n👷 Demo employee accounts:');
  DEMO_EMPLOYEES.forEach(({ email, role, password }) => {
    const icon = role === 'admin' ? '🔑' : role === 'manager' ? '📊' : '🖥️';
    // eslint-disable-next-line no-console
    console.log(`   ${icon} [${role.padEnd(7)}]  ${email.padEnd(36)} pw: ${password}`);
  });

  // eslint-disable-next-line no-console
  console.log('\n🎉 Seed complete!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('❌ Seed failed:', err.message);
  process.exit(1);
});
