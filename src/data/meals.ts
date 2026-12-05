// Valores copiados del prototipo (plan-forma.html). Son estimaciones.
// No cambiar sin revisarlo: son la fuente de verdad del menú inicial.
import type { Meal } from '../domain/types';

/** macros: kcal, p = proteína, c = carbohidratos, f = grasa (g). */
export const MEALS: Meal[] = [
  {"id":"d1","slot":"desayuno","name":"Bol de avena y yogur","ingredients":[{"foodId":"avena","qty":40},{"foodId":"yogurt","qty":200},{"foodId":"frutosrojos","qty":100},{"foodId":"frutossecos","qty":12}],"macros":{"kcal":387,"p":28,"c":45,"f":10}},
  {"id":"d2","slot":"desayuno","name":"Tostadas con huevos","ingredients":[{"foodId":"pan","qty":2},{"foodId":"huevo","qty":2},{"foodId":"tomate","qty":1},{"foodId":"yogurt","qty":100}],"macros":{"kcal":421,"p":31,"c":43,"f":12}},
  {"id":"d3","slot":"desayuno","name":"Tortitas de avena","ingredients":[{"foodId":"avena","qty":40},{"foodId":"huevo","qty":1},{"foodId":"claras","qty":100},{"foodId":"platano","qty":0.5},{"foodId":"cacahuete","qty":15}],"macros":{"kcal":432,"p":27,"c":41,"f":15}},
  {"id":"d4","slot":"desayuno","name":"Yogur con granola","ingredients":[{"foodId":"yogurt","qty":250},{"foodId":"granola","qty":40},{"foodId":"frutosrojos","qty":100},{"foodId":"cacahuete","qty":12}],"macros":{"kcal":420,"p":32,"c":51,"f":12}},
  {"id":"c1","slot":"comida","name":"Pollo con arroz","ingredients":[{"foodId":"pechuga","qty":150},{"foodId":"arroz","qty":60},{"foodId":"verduras","qty":200},{"foodId":"aceite","qty":10}],"macros":{"kcal":530,"p":42,"c":57,"f":13}},
  {"id":"c2","slot":"comida","name":"Pasta boloñesa","ingredients":[{"foodId":"pasta","qty":70},{"foodId":"picada","qty":120},{"foodId":"tomatet","qty":150},{"foodId":"verduras","qty":100},{"foodId":"aceite","qty":5},{"foodId":"parmesano","qty":15}],"macros":{"kcal":565,"p":41,"c":58,"f":17}},
  {"id":"c3","slot":"comida","name":"Lentejas con pollo","ingredients":[{"foodId":"lentejas","qty":100},{"foodId":"pechuga","qty":100},{"foodId":"verduras","qty":150},{"foodId":"aceite","qty":10}],"macros":{"kcal":540,"p":48,"c":58,"f":13}},
  {"id":"c4","slot":"comida","name":"Ensalada de garbanzos y atún","ingredients":[{"foodId":"garbanzos","qty":150},{"foodId":"atun","qty":1},{"foodId":"verduras","qty":200},{"foodId":"aceite","qty":10}],"macros":{"kcal":515,"p":43,"c":50,"f":15}},
  {"id":"c5","slot":"comida","name":"Merluza con patata","ingredients":[{"foodId":"merluza","qty":200},{"foodId":"patata","qty":300},{"foodId":"verduras","qty":200},{"foodId":"aceite","qty":12}],"macros":{"kcal":550,"p":45,"c":61,"f":14}},
  {"id":"m1","slot":"merienda","name":"Whey, manzana y almendras","ingredients":[{"foodId":"whey","qty":30},{"foodId":"manzana","qty":1},{"foodId":"frutossecos","qty":10}],"macros":{"kcal":260,"p":26,"c":24,"f":7}},
  {"id":"m2","slot":"merienda","name":"Yogur, frutos rojos y almendras","ingredients":[{"foodId":"yogurt","qty":200},{"foodId":"frutosrojos","qty":100},{"foodId":"frutossecos","qty":15}],"macros":{"kcal":250,"p":23,"c":21,"f":8}},
  {"id":"m3","slot":"merienda","name":"Requesón, manzana y almendras","ingredients":[{"foodId":"requeson","qty":150},{"foodId":"manzana","qty":1},{"foodId":"frutossecos","qty":10}],"macros":{"kcal":260,"p":19,"c":26,"f":8}},
  {"id":"m4","slot":"merienda","name":"Batido de proteína","ingredients":[{"foodId":"whey","qty":30}],"macros":{"kcal":120,"p":24,"c":2,"f":2}},
  {"id":"n1","slot":"cena","name":"Salmón con patata","ingredients":[{"foodId":"salmon","qty":120},{"foodId":"patata","qty":200},{"foodId":"verduras","qty":200}],"macros":{"kcal":480,"p":31,"c":50,"f":16}},
  {"id":"n2","slot":"cena","name":"Huevos con tostadas","ingredients":[{"foodId":"huevo","qty":3},{"foodId":"claras","qty":100},{"foodId":"pan","qty":2},{"foodId":"verduras","qty":150}],"macros":{"kcal":525,"p":41,"c":44,"f":17}},
  {"id":"n3","slot":"cena","name":"Wok de gambas con arroz","ingredients":[{"foodId":"gambas","qty":150},{"foodId":"arroz","qty":50},{"foodId":"verduras","qty":250},{"foodId":"aceite","qty":8}],"macros":{"kcal":470,"p":38,"c":51,"f":10}},
  {"id":"n4","slot":"cena","name":"Wraps de ternera","ingredients":[{"foodId":"tortilla","qty":1},{"foodId":"picada","qty":120},{"foodId":"aguacate","qty":0.5},{"foodId":"verduras","qty":100}],"macros":{"kcal":475,"p":31,"c":36,"f":20}},
  {"id":"n5","slot":"cena","name":"Pavo al horno con boniato","ingredients":[{"foodId":"pavo","qty":150},{"foodId":"boniato","qty":200},{"foodId":"verduras","qty":200},{"foodId":"aceite","qty":12}],"macros":{"kcal":510,"p":40,"c":50,"f":15}},
  {"id":"n6","slot":"cena","name":"Cena libre (estimada)","ingredients":[],"macros":{"kcal":600,"p":25,"c":65,"f":25}},
];
