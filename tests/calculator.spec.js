import { test, expect } from '@playwright/test';

/** Значение экрана в том виде, в котором его читает логика калькулятора. */
const display = (page) => page.getByTestId('display');

/** Нажать кнопки по очереди (как пользователь — мышью или тапом). */
async function press(page, ...keys) {
  for (const key of keys) {
    await page.locator(`button[data-key="${key}"]`).click();
  }
}

test.describe('Базовая арифметика', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('складывает два числа', async ({ page }) => {
    await press(page, '2', '+', '3', '=');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('вычитает', async ({ page }) => {
    await press(page, '9', '-', '4', '=');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('умножает', async ({ page }) => {
    await press(page, '6', '*', '7', '=');
    await expect(display(page)).toHaveAttribute('data-value', '42');
  });

  test('делит', async ({ page }) => {
    await press(page, '8', '/', '2', '=');
    await expect(display(page)).toHaveAttribute('data-value', '4');
  });

  test('считает цепочку без приоритетов: 2 + 3 × 4 = 20', async ({ page }) => {
    await press(page, '2', '+', '3', '*', '4', '=');
    await expect(display(page)).toHaveAttribute('data-value', '20');
  });

  test('считает цепочку с промежуточным результатом', async ({ page }) => {
    await press(page, '2', '+', '3', '+', '4', '=');
    await expect(display(page)).toHaveAttribute('data-value', '9');
  });

  test('не теряет точность: 0,1 + 0,2 = 0,3', async ({ page }) => {
    await press(page, '.', '1', '+', '.', '2', '=');
    await expect(display(page)).toHaveAttribute('data-value', '0.3');
  });

  test('обрезает бесконечную дробь до 12 значащих цифр', async ({ page }) => {
    await press(page, '1', '/', '3', '=');
    await expect(display(page)).toHaveAttribute('data-value', '0.333333333333');
  });

  test('деление на ноль показывает ошибку и не ломает ввод', async ({ page }) => {
    await press(page, '5', '/', '0', '=');

    await expect(display(page)).toHaveText('Ошибка');
    await expect(display(page)).toHaveAttribute('data-value', 'Error');

    await press(page, '7');
    await expect(display(page)).toHaveAttribute('data-value', '7');
  });

  test('замена оператора: 5 + × 2 = 10', async ({ page }) => {
    await press(page, '5', '+', '*', '2', '=');
    await expect(display(page)).toHaveAttribute('data-value', '10');
  });

  test('повторное «=» повторяет последнюю операцию', async ({ page }) => {
    await press(page, '5', '+', '2', '=');
    await expect(display(page)).toHaveAttribute('data-value', '7');

    await press(page, '=');
    await expect(display(page)).toHaveAttribute('data-value', '9');

    await press(page, '=');
    await expect(display(page)).toHaveAttribute('data-value', '11');
  });

  test('«5 + =» использует текущее число как второй операнд', async ({ page }) => {
    await press(page, '5', '+', '=');
    await expect(display(page)).toHaveAttribute('data-value', '10');
  });

  test('не показывает отрицательный ноль', async ({ page }) => {
    await press(page, '0', '-', '0', '=');
    await expect(display(page)).toHaveAttribute('data-value', '0');
  });
});

test.describe('Ввод числа', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('игнорирует ведущие нули', async ({ page }) => {
    await press(page, '0', '0', '7');
    await expect(display(page)).toHaveAttribute('data-value', '7');
  });

  test('разрешает только одну точку', async ({ page }) => {
    await press(page, '1', '.', '.', '2');
    await expect(display(page)).toHaveAttribute('data-value', '1.2');
  });

  test('точка в начале даёт 0,x', async ({ page }) => {
    await press(page, '.', '5');
    await expect(display(page)).toHaveAttribute('data-value', '0.5');
  });

  test('backspace удаляет по одному символу', async ({ page }) => {
    await press(page, '1', '2', '3');
    await press(page, 'back');
    await expect(display(page)).toHaveAttribute('data-value', '12');

    await press(page, 'back', 'back');
    await expect(display(page)).toHaveAttribute('data-value', '0');
  });

  test('backspace не стирает отрицательный знак в пустоту', async ({ page }) => {
    await press(page, '5', 'neg', 'back', 'back');
    await expect(display(page)).toHaveAttribute('data-value', '0');
  });

  test('± меняет знак туда и обратно', async ({ page }) => {
    await press(page, '5', 'neg');
    await expect(display(page)).toHaveAttribute('data-value', '-5');

    await press(page, 'neg');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('группирует разряды пробелами', async ({ page }) => {
    await press(page, '1', '2', '3', '4', '5', '6', '7');
    await expect(display(page)).toHaveText('1 234 567');
  });

  test('«C» сбрасывает всё, но не память', async ({ page }) => {
    await press(page, '5', 'M+', '9', '+', '1', 'C');
    await expect(display(page)).toHaveAttribute('data-value', '0');
    await expect(page.getByTestId('expression')).toHaveText('');
    await expect(page.getByTestId('memory-indicator')).toHaveClass(/is-visible/);
  });
});

test.describe('Проценты', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('200 + 10% = 220', async ({ page }) => {
    await press(page, '2', '0', '0', '+', '1', '0', '%', '=');
    await expect(display(page)).toHaveAttribute('data-value', '220');
  });

  test('200 − 10% = 180', async ({ page }) => {
    await press(page, '2', '0', '0', '-', '1', '0', '%', '=');
    await expect(display(page)).toHaveAttribute('data-value', '180');
  });

  test('50 × 10% = 5', async ({ page }) => {
    await press(page, '5', '0', '*', '1', '0', '%', '=');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('50% без операции = 0,5', async ({ page }) => {
    await press(page, '5', '0', '%');
    await expect(display(page)).toHaveAttribute('data-value', '0.5');
  });
});

test.describe('Память', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('кнопки MC и MR заблокированы при пустой памяти', async ({ page }) => {
    await expect(page.locator('button[data-key="MC"]')).toBeDisabled();
    await expect(page.locator('button[data-key="MR"]')).toBeDisabled();
    await expect(page.getByTestId('memory-indicator')).not.toHaveClass(/is-visible/);
  });

  test('M+ и MR сохраняют и возвращают число', async ({ page }) => {
    await press(page, '5', 'M+');
    await expect(page.getByTestId('memory-indicator')).toHaveClass(/is-visible/);

    await press(page, 'C', 'MR');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('M− вычитает из памяти', async ({ page }) => {
    await press(page, '1', '0', 'M+');
    await press(page, '3', 'M-', 'C', 'MR');
    await expect(display(page)).toHaveAttribute('data-value', '7');
  });

  test('MC очищает память', async ({ page }) => {
    await press(page, '5', 'M+', 'MC');
    await expect(page.getByTestId('memory-indicator')).not.toHaveClass(/is-visible/);
    await expect(page.locator('button[data-key="MR"]')).toBeDisabled();
  });
});

test.describe('Клавиатура', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('цифры, операторы и Enter считают', async ({ page }) => {
    await page.keyboard.type('2+3');
    await page.keyboard.press('Enter');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('поддерживает *, / и -', async ({ page }) => {
    await page.keyboard.type('8/2');
    await page.keyboard.press('Enter');
    await expect(display(page)).toHaveAttribute('data-value', '4');

    await page.keyboard.press('Escape');
    await page.keyboard.type('6*7');
    await page.keyboard.press('Enter');
    await expect(display(page)).toHaveAttribute('data-value', '42');

    await page.keyboard.press('Escape');
    await page.keyboard.type('9-4');
    await page.keyboard.press('Enter');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });

  test('Escape очищает, Backspace удаляет', async ({ page }) => {
    await page.keyboard.type('123');
    await page.keyboard.press('Backspace');
    await expect(display(page)).toHaveAttribute('data-value', '12');

    await page.keyboard.press('Escape');
    await expect(display(page)).toHaveAttribute('data-value', '0');
  });

  test('Enter не дублирует клик по кнопке в фокусе', async ({ page }) => {
    await press(page, '5', '+', '2');
    await page.keyboard.press('Enter');
    await expect(display(page)).toHaveAttribute('data-value', '7');
  });

  test('не перехватывает горячие клавиши с Ctrl/Cmd', async ({ page }) => {
    await page.keyboard.type('5');
    await page.keyboard.press('Control+a');
    await expect(display(page)).toHaveAttribute('data-value', '5');
  });
});
