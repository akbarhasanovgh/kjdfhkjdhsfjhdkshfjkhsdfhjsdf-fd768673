import { useState, useMemo } from 'react';
import { ArrowLeft, MagnifyingGlass } from "@phosphor-icons/react";

interface Element {
  z: number; // atomic number
  sym: string;
  name: string;
  mass: string;
  cat: string; // category
  eConfig: string; // electron configuration
  year: string; // discovery year
  group: number; // column (1-18, 0 for lanthanides/actinides row)
  period: number; // row (1-7, 8-9 for lanthanides/actinides)
}

// All 118 elements with real data
const ELEMENTS: Element[] = [
  // Period 1
  { z: 1, sym: 'H', name: 'Hydrogen', mass: '1.008', cat: 'nonmetal', eConfig: '1s¹', year: '1766', group: 1, period: 1 },
  { z: 2, sym: 'He', name: 'Helium', mass: '4.003', cat: 'noble-gas', eConfig: '1s²', year: '1868', group: 18, period: 1 },
  // Period 2
  { z: 3, sym: 'Li', name: 'Lithium', mass: '6.941', cat: 'alkali', eConfig: '[He] 2s¹', year: '1817', group: 1, period: 2 },
  { z: 4, sym: 'Be', name: 'Beryllium', mass: '9.012', cat: 'alkaline', eConfig: '[He] 2s²', year: '1798', group: 2, period: 2 },
  { z: 5, sym: 'B', name: 'Boron', mass: '10.81', cat: 'metalloid', eConfig: '[He] 2s² 2p¹', year: '1808', group: 13, period: 2 },
  { z: 6, sym: 'C', name: 'Carbon', mass: '12.01', cat: 'nonmetal', eConfig: '[He] 2s² 2p²', year: 'Qadimiy', group: 14, period: 2 },
  { z: 7, sym: 'N', name: 'Nitrogen', mass: '14.01', cat: 'nonmetal', eConfig: '[He] 2s² 2p³', year: '1772', group: 15, period: 2 },
  { z: 8, sym: 'O', name: 'Oxygen', mass: '16.00', cat: 'nonmetal', eConfig: '[He] 2s² 2p⁴', year: '1774', group: 16, period: 2 },
  { z: 9, sym: 'F', name: 'Fluorine', mass: '19.00', cat: 'nonmetal', eConfig: '[He] 2s² 2p⁵', year: '1886', group: 17, period: 2 },
  { z: 10, sym: 'Ne', name: 'Neon', mass: '20.18', cat: 'noble-gas', eConfig: '[He] 2s² 2p⁶', year: '1898', group: 18, period: 2 },
  // Period 3
  { z: 11, sym: 'Na', name: 'Sodium', mass: '22.99', cat: 'alkali', eConfig: '[Ne] 3s¹', year: '1807', group: 1, period: 3 },
  { z: 12, sym: 'Mg', name: 'Magnesium', mass: '24.31', cat: 'alkaline', eConfig: '[Ne] 3s²', year: '1755', group: 2, period: 3 },
  { z: 13, sym: 'Al', name: 'Aluminium', mass: '26.98', cat: 'post-transition', eConfig: '[Ne] 3s² 3p¹', year: '1825', group: 13, period: 3 },
  { z: 14, sym: 'Si', name: 'Silicon', mass: '28.09', cat: 'metalloid', eConfig: '[Ne] 3s² 3p²', year: '1824', group: 14, period: 3 },
  { z: 15, sym: 'P', name: 'Phosphorus', mass: '30.97', cat: 'nonmetal', eConfig: '[Ne] 3s² 3p³', year: '1669', group: 15, period: 3 },
  { z: 16, sym: 'S', name: 'Sulfur', mass: '32.07', cat: 'nonmetal', eConfig: '[Ne] 3s² 3p⁴', year: 'Qadimiy', group: 16, period: 3 },
  { z: 17, sym: 'Cl', name: 'Chlorine', mass: '35.45', cat: 'nonmetal', eConfig: '[Ne] 3s² 3p⁵', year: '1774', group: 17, period: 3 },
  { z: 18, sym: 'Ar', name: 'Argon', mass: '39.95', cat: 'noble-gas', eConfig: '[Ne] 3s² 3p⁶', year: '1894', group: 18, period: 3 },
  // Period 4
  { z: 19, sym: 'K', name: 'Potassium', mass: '39.10', cat: 'alkali', eConfig: '[Ar] 4s¹', year: '1807', group: 1, period: 4 },
  { z: 20, sym: 'Ca', name: 'Calcium', mass: '40.08', cat: 'alkaline', eConfig: '[Ar] 4s²', year: '1808', group: 2, period: 4 },
  { z: 21, sym: 'Sc', name: 'Scandium', mass: '44.96', cat: 'transition', eConfig: '[Ar] 3d¹ 4s²', year: '1879', group: 3, period: 4 },
  { z: 22, sym: 'Ti', name: 'Titanium', mass: '47.87', cat: 'transition', eConfig: '[Ar] 3d² 4s²', year: '1791', group: 4, period: 4 },
  { z: 23, sym: 'V', name: 'Vanadium', mass: '50.94', cat: 'transition', eConfig: '[Ar] 3d³ 4s²', year: '1801', group: 5, period: 4 },
  { z: 24, sym: 'Cr', name: 'Chromium', mass: '52.00', cat: 'transition', eConfig: '[Ar] 3d⁵ 4s¹', year: '1797', group: 6, period: 4 },
  { z: 25, sym: 'Mn', name: 'Manganese', mass: '54.94', cat: 'transition', eConfig: '[Ar] 3d⁵ 4s²', year: '1774', group: 7, period: 4 },
  { z: 26, sym: 'Fe', name: 'Iron', mass: '55.85', cat: 'transition', eConfig: '[Ar] 3d⁶ 4s²', year: 'Qadimiy', group: 8, period: 4 },
  { z: 27, sym: 'Co', name: 'Cobalt', mass: '58.93', cat: 'transition', eConfig: '[Ar] 3d⁷ 4s²', year: '1735', group: 9, period: 4 },
  { z: 28, sym: 'Ni', name: 'Nickel', mass: '58.69', cat: 'transition', eConfig: '[Ar] 3d⁸ 4s²', year: '1751', group: 10, period: 4 },
  { z: 29, sym: 'Cu', name: 'Copper', mass: '63.55', cat: 'transition', eConfig: '[Ar] 3d¹⁰ 4s¹', year: 'Qadimiy', group: 11, period: 4 },
  { z: 30, sym: 'Zn', name: 'Zinc', mass: '65.38', cat: 'transition', eConfig: '[Ar] 3d¹⁰ 4s²', year: 'Qadimiy', group: 12, period: 4 },
  { z: 31, sym: 'Ga', name: 'Gallium', mass: '69.72', cat: 'post-transition', eConfig: '[Ar] 3d¹⁰ 4s² 4p¹', year: '1875', group: 13, period: 4 },
  { z: 32, sym: 'Ge', name: 'Germanium', mass: '72.63', cat: 'metalloid', eConfig: '[Ar] 3d¹⁰ 4s² 4p²', year: '1886', group: 14, period: 4 },
  { z: 33, sym: 'As', name: 'Arsenic', mass: '74.92', cat: 'metalloid', eConfig: '[Ar] 3d¹⁰ 4s² 4p³', year: 'Qadimiy', group: 15, period: 4 },
  { z: 34, sym: 'Se', name: 'Selenium', mass: '78.97', cat: 'nonmetal', eConfig: '[Ar] 3d¹⁰ 4s² 4p⁴', year: '1817', group: 16, period: 4 },
  { z: 35, sym: 'Br', name: 'Bromine', mass: '79.90', cat: 'nonmetal', eConfig: '[Ar] 3d¹⁰ 4s² 4p⁵', year: '1826', group: 17, period: 4 },
  { z: 36, sym: 'Kr', name: 'Krypton', mass: '83.80', cat: 'noble-gas', eConfig: '[Ar] 3d¹⁰ 4s² 4p⁶', year: '1898', group: 18, period: 4 },
  // Period 5
  { z: 37, sym: 'Rb', name: 'Rubidium', mass: '85.47', cat: 'alkali', eConfig: '[Kr] 5s¹', year: '1861', group: 1, period: 5 },
  { z: 38, sym: 'Sr', name: 'Strontium', mass: '87.62', cat: 'alkaline', eConfig: '[Kr] 5s²', year: '1790', group: 2, period: 5 },
  { z: 39, sym: 'Y', name: 'Yttrium', mass: '88.91', cat: 'transition', eConfig: '[Kr] 4d¹ 5s²', year: '1794', group: 3, period: 5 },
  { z: 40, sym: 'Zr', name: 'Zirconium', mass: '91.22', cat: 'transition', eConfig: '[Kr] 4d² 5s²', year: '1789', group: 4, period: 5 },
  { z: 41, sym: 'Nb', name: 'Niobium', mass: '92.91', cat: 'transition', eConfig: '[Kr] 4d⁴ 5s¹', year: '1801', group: 5, period: 5 },
  { z: 42, sym: 'Mo', name: 'Molybdenum', mass: '95.95', cat: 'transition', eConfig: '[Kr] 4d⁵ 5s¹', year: '1781', group: 6, period: 5 },
  { z: 43, sym: 'Tc', name: 'Technetium', mass: '(98)', cat: 'transition', eConfig: '[Kr] 4d⁵ 5s²', year: '1937', group: 7, period: 5 },
  { z: 44, sym: 'Ru', name: 'Ruthenium', mass: '101.1', cat: 'transition', eConfig: '[Kr] 4d⁷ 5s¹', year: '1844', group: 8, period: 5 },
  { z: 45, sym: 'Rh', name: 'Rhodium', mass: '102.9', cat: 'transition', eConfig: '[Kr] 4d⁸ 5s¹', year: '1803', group: 9, period: 5 },
  { z: 46, sym: 'Pd', name: 'Palladium', mass: '106.4', cat: 'transition', eConfig: '[Kr] 4d¹⁰', year: '1803', group: 10, period: 5 },
  { z: 47, sym: 'Ag', name: 'Silver', mass: '107.9', cat: 'transition', eConfig: '[Kr] 4d¹⁰ 5s¹', year: 'Qadimiy', group: 11, period: 5 },
  { z: 48, sym: 'Cd', name: 'Cadmium', mass: '112.4', cat: 'transition', eConfig: '[Kr] 4d¹⁰ 5s²', year: '1817', group: 12, period: 5 },
  { z: 49, sym: 'In', name: 'Indium', mass: '114.8', cat: 'post-transition', eConfig: '[Kr] 4d¹⁰ 5s² 5p¹', year: '1863', group: 13, period: 5 },
  { z: 50, sym: 'Sn', name: 'Tin', mass: '118.7', cat: 'post-transition', eConfig: '[Kr] 4d¹⁰ 5s² 5p²', year: 'Qadimiy', group: 14, period: 5 },
  { z: 51, sym: 'Sb', name: 'Antimony', mass: '121.8', cat: 'metalloid', eConfig: '[Kr] 4d¹⁰ 5s² 5p³', year: 'Qadimiy', group: 15, period: 5 },
  { z: 52, sym: 'Te', name: 'Tellurium', mass: '127.6', cat: 'metalloid', eConfig: '[Kr] 4d¹⁰ 5s² 5p⁴', year: '1783', group: 16, period: 5 },
  { z: 53, sym: 'I', name: 'Iodine', mass: '126.9', cat: 'nonmetal', eConfig: '[Kr] 4d¹⁰ 5s² 5p⁵', year: '1811', group: 17, period: 5 },
  { z: 54, sym: 'Xe', name: 'Xenon', mass: '131.3', cat: 'noble-gas', eConfig: '[Kr] 4d¹⁰ 5s² 5p⁶', year: '1898', group: 18, period: 5 },
  // Period 6
  { z: 55, sym: 'Cs', name: 'Caesium', mass: '132.9', cat: 'alkali', eConfig: '[Xe] 6s¹', year: '1860', group: 1, period: 6 },
  { z: 56, sym: 'Ba', name: 'Barium', mass: '137.3', cat: 'alkaline', eConfig: '[Xe] 6s²', year: '1808', group: 2, period: 6 },
  // Lanthanides (period 8 = display row for lanthanides)
  { z: 57, sym: 'La', name: 'Lanthanum', mass: '138.9', cat: 'lanthanide', eConfig: '[Xe] 5d¹ 6s²', year: '1839', group: 3, period: 8 },
  { z: 58, sym: 'Ce', name: 'Cerium', mass: '140.1', cat: 'lanthanide', eConfig: '[Xe] 4f¹ 5d¹ 6s²', year: '1803', group: 4, period: 8 },
  { z: 59, sym: 'Pr', name: 'Praseodymium', mass: '140.9', cat: 'lanthanide', eConfig: '[Xe] 4f³ 6s²', year: '1885', group: 5, period: 8 },
  { z: 60, sym: 'Nd', name: 'Neodymium', mass: '144.2', cat: 'lanthanide', eConfig: '[Xe] 4f⁴ 6s²', year: '1885', group: 6, period: 8 },
  { z: 61, sym: 'Pm', name: 'Promethium', mass: '(145)', cat: 'lanthanide', eConfig: '[Xe] 4f⁵ 6s²', year: '1945', group: 7, period: 8 },
  { z: 62, sym: 'Sm', name: 'Samarium', mass: '150.4', cat: 'lanthanide', eConfig: '[Xe] 4f⁶ 6s²', year: '1879', group: 8, period: 8 },
  { z: 63, sym: 'Eu', name: 'Europium', mass: '152.0', cat: 'lanthanide', eConfig: '[Xe] 4f⁷ 6s²', year: '1901', group: 9, period: 8 },
  { z: 64, sym: 'Gd', name: 'Gadolinium', mass: '157.3', cat: 'lanthanide', eConfig: '[Xe] 4f⁷ 5d¹ 6s²', year: '1880', group: 10, period: 8 },
  { z: 65, sym: 'Tb', name: 'Terbium', mass: '158.9', cat: 'lanthanide', eConfig: '[Xe] 4f⁹ 6s²', year: '1843', group: 11, period: 8 },
  { z: 66, sym: 'Dy', name: 'Dysprosium', mass: '162.5', cat: 'lanthanide', eConfig: '[Xe] 4f¹⁰ 6s²', year: '1886', group: 12, period: 8 },
  { z: 67, sym: 'Ho', name: 'Holmium', mass: '164.9', cat: 'lanthanide', eConfig: '[Xe] 4f¹¹ 6s²', year: '1878', group: 13, period: 8 },
  { z: 68, sym: 'Er', name: 'Erbium', mass: '167.3', cat: 'lanthanide', eConfig: '[Xe] 4f¹² 6s²', year: '1843', group: 14, period: 8 },
  { z: 69, sym: 'Tm', name: 'Thulium', mass: '168.9', cat: 'lanthanide', eConfig: '[Xe] 4f¹³ 6s²', year: '1879', group: 15, period: 8 },
  { z: 70, sym: 'Yb', name: 'Ytterbium', mass: '173.0', cat: 'lanthanide', eConfig: '[Xe] 4f¹⁴ 6s²', year: '1878', group: 16, period: 8 },
  { z: 71, sym: 'Lu', name: 'Lutetium', mass: '175.0', cat: 'lanthanide', eConfig: '[Xe] 4f¹⁴ 5d¹ 6s²', year: '1907', group: 17, period: 8 },
  // Back to period 6
  { z: 72, sym: 'Hf', name: 'Hafnium', mass: '178.5', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d² 6s²', year: '1923', group: 4, period: 6 },
  { z: 73, sym: 'Ta', name: 'Tantalum', mass: '180.9', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d³ 6s²', year: '1802', group: 5, period: 6 },
  { z: 74, sym: 'W', name: 'Tungsten', mass: '183.8', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d⁴ 6s²', year: '1783', group: 6, period: 6 },
  { z: 75, sym: 'Re', name: 'Rhenium', mass: '186.2', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d⁵ 6s²', year: '1925', group: 7, period: 6 },
  { z: 76, sym: 'Os', name: 'Osmium', mass: '190.2', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d⁶ 6s²', year: '1803', group: 8, period: 6 },
  { z: 77, sym: 'Ir', name: 'Iridium', mass: '192.2', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d⁷ 6s²', year: '1803', group: 9, period: 6 },
  { z: 78, sym: 'Pt', name: 'Platinum', mass: '195.1', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d⁹ 6s¹', year: '1735', group: 10, period: 6 },
  { z: 79, sym: 'Au', name: 'Gold', mass: '197.0', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s¹', year: 'Qadimiy', group: 11, period: 6 },
  { z: 80, sym: 'Hg', name: 'Mercury', mass: '200.6', cat: 'transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s²', year: 'Qadimiy', group: 12, period: 6 },
  { z: 81, sym: 'Tl', name: 'Thallium', mass: '204.4', cat: 'post-transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p¹', year: '1861', group: 13, period: 6 },
  { z: 82, sym: 'Pb', name: 'Lead', mass: '207.2', cat: 'post-transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p²', year: 'Qadimiy', group: 14, period: 6 },
  { z: 83, sym: 'Bi', name: 'Bismuth', mass: '209.0', cat: 'post-transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p³', year: '1753', group: 15, period: 6 },
  { z: 84, sym: 'Po', name: 'Polonium', mass: '(209)', cat: 'post-transition', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁴', year: '1898', group: 16, period: 6 },
  { z: 85, sym: 'At', name: 'Astatine', mass: '(210)', cat: 'metalloid', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁵', year: '1940', group: 17, period: 6 },
  { z: 86, sym: 'Rn', name: 'Radon', mass: '(222)', cat: 'noble-gas', eConfig: '[Xe] 4f¹⁴ 5d¹⁰ 6s² 6p⁶', year: '1900', group: 18, period: 6 },
  // Period 7
  { z: 87, sym: 'Fr', name: 'Francium', mass: '(223)', cat: 'alkali', eConfig: '[Rn] 7s¹', year: '1939', group: 1, period: 7 },
  { z: 88, sym: 'Ra', name: 'Radium', mass: '(226)', cat: 'alkaline', eConfig: '[Rn] 7s²', year: '1898', group: 2, period: 7 },
  // Actinides (period 9 = display row for actinides)
  { z: 89, sym: 'Ac', name: 'Actinium', mass: '(227)', cat: 'actinide', eConfig: '[Rn] 6d¹ 7s²', year: '1899', group: 3, period: 9 },
  { z: 90, sym: 'Th', name: 'Thorium', mass: '232.0', cat: 'actinide', eConfig: '[Rn] 6d² 7s²', year: '1829', group: 4, period: 9 },
  { z: 91, sym: 'Pa', name: 'Protactinium', mass: '231.0', cat: 'actinide', eConfig: '[Rn] 5f² 6d¹ 7s²', year: '1913', group: 5, period: 9 },
  { z: 92, sym: 'U', name: 'Uranium', mass: '238.0', cat: 'actinide', eConfig: '[Rn] 5f³ 6d¹ 7s²', year: '1789', group: 6, period: 9 },
  { z: 93, sym: 'Np', name: 'Neptunium', mass: '(237)', cat: 'actinide', eConfig: '[Rn] 5f⁴ 6d¹ 7s²', year: '1940', group: 7, period: 9 },
  { z: 94, sym: 'Pu', name: 'Plutonium', mass: '(244)', cat: 'actinide', eConfig: '[Rn] 5f⁶ 7s²', year: '1940', group: 8, period: 9 },
  { z: 95, sym: 'Am', name: 'Americium', mass: '(243)', cat: 'actinide', eConfig: '[Rn] 5f⁷ 7s²', year: '1944', group: 9, period: 9 },
  { z: 96, sym: 'Cm', name: 'Curium', mass: '(247)', cat: 'actinide', eConfig: '[Rn] 5f⁷ 6d¹ 7s²', year: '1944', group: 10, period: 9 },
  { z: 97, sym: 'Bk', name: 'Berkelium', mass: '(247)', cat: 'actinide', eConfig: '[Rn] 5f⁹ 7s²', year: '1949', group: 11, period: 9 },
  { z: 98, sym: 'Cf', name: 'Californium', mass: '(251)', cat: 'actinide', eConfig: '[Rn] 5f¹⁰ 7s²', year: '1950', group: 12, period: 9 },
  { z: 99, sym: 'Es', name: 'Einsteinium', mass: '(252)', cat: 'actinide', eConfig: '[Rn] 5f¹¹ 7s²', year: '1952', group: 13, period: 9 },
  { z: 100, sym: 'Fm', name: 'Fermium', mass: '(257)', cat: 'actinide', eConfig: '[Rn] 5f¹² 7s²', year: '1952', group: 14, period: 9 },
  { z: 101, sym: 'Md', name: 'Mendelevium', mass: '(258)', cat: 'actinide', eConfig: '[Rn] 5f¹³ 7s²', year: '1955', group: 15, period: 9 },
  { z: 102, sym: 'No', name: 'Nobelium', mass: '(259)', cat: 'actinide', eConfig: '[Rn] 5f¹⁴ 7s²', year: '1966', group: 16, period: 9 },
  { z: 103, sym: 'Lr', name: 'Lawrencium', mass: '(266)', cat: 'actinide', eConfig: '[Rn] 5f¹⁴ 7s² 7p¹', year: '1961', group: 17, period: 9 },
  // Back to period 7
  { z: 104, sym: 'Rf', name: 'Rutherfordium', mass: '(267)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d² 7s²', year: '1969', group: 4, period: 7 },
  { z: 105, sym: 'Db', name: 'Dubnium', mass: '(268)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d³ 7s²', year: '1970', group: 5, period: 7 },
  { z: 106, sym: 'Sg', name: 'Seaborgium', mass: '(269)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁴ 7s²', year: '1974', group: 6, period: 7 },
  { z: 107, sym: 'Bh', name: 'Bohrium', mass: '(270)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁵ 7s²', year: '1981', group: 7, period: 7 },
  { z: 108, sym: 'Hs', name: 'Hassium', mass: '(277)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁶ 7s²', year: '1984', group: 8, period: 7 },
  { z: 109, sym: 'Mt', name: 'Meitnerium', mass: '(278)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁷ 7s²', year: '1982', group: 9, period: 7 },
  { z: 110, sym: 'Ds', name: 'Darmstadtium', mass: '(281)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁸ 7s²', year: '1994', group: 10, period: 7 },
  { z: 111, sym: 'Rg', name: 'Roentgenium', mass: '(282)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d⁹ 7s²', year: '1994', group: 11, period: 7 },
  { z: 112, sym: 'Cn', name: 'Copernicium', mass: '(285)', cat: 'transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s²', year: '1996', group: 12, period: 7 },
  { z: 113, sym: 'Nh', name: 'Nihonium', mass: '(286)', cat: 'post-transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p¹', year: '2003', group: 13, period: 7 },
  { z: 114, sym: 'Fl', name: 'Flerovium', mass: '(289)', cat: 'post-transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p²', year: '1999', group: 14, period: 7 },
  { z: 115, sym: 'Mc', name: 'Moscovium', mass: '(290)', cat: 'post-transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p³', year: '2003', group: 15, period: 7 },
  { z: 116, sym: 'Lv', name: 'Livermorium', mass: '(293)', cat: 'post-transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁴', year: '2000', group: 16, period: 7 },
  { z: 117, sym: 'Ts', name: 'Tennessine', mass: '(294)', cat: 'post-transition', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁵', year: '2010', group: 17, period: 7 },
  { z: 118, sym: 'Og', name: 'Oganesson', mass: '(294)', cat: 'noble-gas', eConfig: '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶', year: '2002', group: 18, period: 7 },
];

const CAT_COLORS: Record<string, string> = {
  'alkali': 'bg-red-500/80 hover:bg-red-500',
  'alkaline': 'bg-orange-500/80 hover:bg-orange-500',
  'transition': 'bg-yellow-500/80 hover:bg-yellow-500',
  'post-transition': 'bg-green-500/80 hover:bg-green-500',
  'metalloid': 'bg-teal-500/80 hover:bg-teal-500',
  'nonmetal': 'bg-sky-500/80 hover:bg-sky-500',
  'noble-gas': 'bg-purple-500/80 hover:bg-purple-500',
  'lanthanide': 'bg-pink-500/80 hover:bg-pink-500',
  'actinide': 'bg-rose-400/80 hover:bg-rose-400',
};

const CAT_BORDER: Record<string, string> = {
  'alkali': 'border-red-500',
  'alkaline': 'border-orange-500',
  'transition': 'border-yellow-500',
  'post-transition': 'border-green-500',
  'metalloid': 'border-teal-500',
  'nonmetal': 'border-sky-500',
  'noble-gas': 'border-purple-500',
  'lanthanide': 'border-pink-500',
  'actinide': 'border-rose-400',
};

const CAT_LABELS: Record<string, string> = {
  'alkali': 'Ishqoriy metallar',
  'alkaline': 'Ishqoriy-yer metallar',
  'transition': "O'tish metallar",
  'post-transition': "Post-o'tish metallar",
  'metalloid': 'Yarim metallar',
  'nonmetal': 'Metalmaslar',
  'noble-gas': 'Nodir gazlar',
  'lanthanide': 'Lantanoidlar',
  'actinide': 'Aktinoidlar',
};

function ElementCell({ el, onClick, isHighlighted }: { el: Element; onClick: () => void; isHighlighted: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`
        relative flex flex-col items-center justify-center p-0.5 
        border border-foreground/10 text-white font-bold cursor-pointer 
        transition-all duration-150 
        ${CAT_COLORS[el.cat] || 'bg-muted'}
        ${isHighlighted ? 'ring-2 ring-foreground scale-110 z-10' : ''}
      `}
      style={{ gridColumn: el.group, gridRow: el.period }}
      title={`${el.z} ${el.name} (${el.sym})`}
    >
      <span className="text-[7px] leading-none opacity-80">{el.z}</span>
      <span className="text-[11px] leading-tight font-black">{el.sym}</span>
      <span className="text-[5px] leading-none opacity-70 truncate w-full text-center">{el.mass}</span>
    </button>
  );
}

export function PeriodicTableWidget({ widgetId }: { widgetId: string }) {
  const [selected, setSelected] = useState<Element | null>(null);
  const [search, setSearch] = useState('');
  const [highlightCat, setHighlightCat] = useState<string | null>(null);

  const matchedIds = useMemo(() => {
    if (!search) return new Set<number>();
    const q = search.toLowerCase();
    return new Set(
      ELEMENTS.filter(e =>
        e.name.toLowerCase().includes(q) ||
        e.sym.toLowerCase() === q ||
        String(e.z) === q
      ).map(e => e.z)
    );
  }, [search]);

  if (selected) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center gap-2 p-3 border-b border-border shrink-0">
          <button onClick={() => setSelected(null)} className="p-1 hover:bg-secondary rounded">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="font-black text-sm">{selected.name}</span>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-20 h-20 flex flex-col items-center justify-center border-2 ${CAT_BORDER[selected.cat]} ${CAT_COLORS[selected.cat]} text-white`}>
              <span className="text-xs opacity-80">{selected.z}</span>
              <span className="text-3xl font-black">{selected.sym}</span>
              <span className="text-[10px] opacity-80">{selected.mass}</span>
            </div>
            <div>
              <h2 className="text-xl font-black">{selected.name}</h2>
              <p className="text-xs text-muted-foreground">{CAT_LABELS[selected.cat] || selected.cat}</p>
            </div>
          </div>

          <div className="space-y-3">
            <InfoRow label="Atom raqami" value={String(selected.z)} />
            <InfoRow label="Atom massasi" value={`${selected.mass} a.m.u.`} />
            <InfoRow label="Elektron konfiguratsiyasi" value={selected.eConfig} />
            <InfoRow label="Kashf etilgan yili" value={selected.year} />
            <InfoRow label="Kategoriya" value={CAT_LABELS[selected.cat] || selected.cat} />
            <InfoRow label="Davr" value={String(selected.period <= 7 ? selected.period : selected.period === 8 ? 6 : 7)} />
            <InfoRow label="Guruh" value={selected.period >= 8 ? 'Lantanoid/Aktinoid' : String(selected.group)} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* MagnifyingGlass */}
      <div className="p-2 border-b border-border shrink-0">
        <div className="relative">
          <MagnifyingGlass className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Element qidiring (nomi, belgi, raqam)..."
            className="w-full h-7 pl-7 pr-2 text-[11px] border-2 border-foreground/20 bg-background text-foreground focus:outline-none focus:border-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto min-h-0 p-2">
        <div
          className="grid gap-[1px] w-full"
          style={{
            gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(9, minmax(0, 1fr))',
          }}
        >
          {ELEMENTS.map(el => (
            <ElementCell
              key={el.z}
              el={el}
              onClick={() => setSelected(el)}
              isHighlighted={
                (search && matchedIds.has(el.z)) ||
                (highlightCat !== null && el.cat === highlightCat)
              }
            />
          ))}
          {/* Lanthanide/Actinide labels */}
          <div
            className="flex items-center justify-end pr-1 text-[8px] text-muted-foreground font-bold"
            style={{ gridColumn: '1 / 3', gridRow: 8 }}
          >
            La-Lu →
          </div>
          <div
            className="flex items-center justify-end pr-1 text-[8px] text-muted-foreground font-bold"
            style={{ gridColumn: '1 / 3', gridRow: 9 }}
          >
            Ac-Lr →
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-1 mt-2 px-1">
          {Object.entries(CAT_LABELS).map(([key, label]) => (
            <button
              key={key}
              onMouseEnter={() => setHighlightCat(key)}
              onMouseLeave={() => setHighlightCat(null)}
              className={`flex items-center gap-1 text-[8px] px-1.5 py-0.5 border transition-all ${
                highlightCat === key ? 'border-foreground' : 'border-foreground/10'
              }`}
            >
              <span className={`w-2 h-2 inline-block ${CAT_COLORS[key]}`} />
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start gap-2 py-2 border-b border-border">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-bold text-right">{value}</span>
    </div>
  );
}
