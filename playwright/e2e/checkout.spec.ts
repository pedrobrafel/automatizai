import { test, expect } from '../support/fixtures'
import { deleteOrderByEmail } from '../support/database/orderRepository'

test.describe('Checkout', () => {

    test.describe('Validações de campos obrigatórios', () => {

        test.beforeEach(async ({ page, app }) => {
            await page.goto('/order')
            await expect(page.getByRole('heading', { name: 'Finalizar Pedido' })).toBeVisible()
            alerts = app.checkout.elements.alerts
        })

        let alerts: any

        test('deve validar obrigatoriedade de todos os campos em branco', async ({ app }) => {
            await app.checkout.submit()

            await expect(alerts.name).toHaveText('Nome deve ter pelo menos 2 caracteres')
            await expect(alerts.lastname).toHaveText('Sobrenome deve ter pelo menos 2 caracteres')
            await expect(alerts.email).toHaveText('Email inválido')
            await expect(alerts.phone).toHaveText('Telefone inválido')
            await expect(alerts.document).toHaveText('CPF inválido')
            await expect(alerts.store).toHaveText('Selecione uma loja')
            await expect(alerts.terms).toHaveText('Aceite os termos')
        })

        test('deve validar limite mínimo de caracteres para Nome e Sobrenome', async ({ app }) => {
            const customer = {
                name: 'A',
                lastname: 'B',
                email: 'papito@teste.com',
                document: '00000014141',
                phone: '(11) 99999-9999'
            }

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await expect(alerts.name).toHaveText('Nome deve ter pelo menos 2 caracteres')
            await expect(alerts.lastname).toHaveText('Sobrenome deve ter pelo menos 2 caracteres')
        })

        test('deve exibir erro para e-mail com formato inválido', async ({ app }) => {
            const customer = {
                name: 'Fernando',
                lastname: 'Papito',
                email: 'papito@.com',
                document: '00000014141',
                phone: '(11) 99999-9999'
            }

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await expect(alerts.email).toHaveText('Email inválido')
        })

        test('deve exibir erro para CPF inválido', async ({ app }) => {
            const customer = {
                name: 'Fernando',
                lastname: 'Papito',
                email: 'papito@test.com',
                document: '00000014199',
                phone: '(11) 99999-9999'
            }

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await expect(alerts.document).toHaveText('CPF inválido')
        })

        test('deve exigir o aceite dos termos ao finalizar com dados válidos', async ({ app }) => {
            const customer = {
                name: 'Fernando',
                lastname: 'Papito',
                email: 'papito@test.com',
                document: '05366127068',
                phone: '(11) 99999-9999'
            }

            await app.checkout.fillCheckoutForm(customer, { acceptTerms: false })
            await expect(app.checkout.elements.terms).not.toBeChecked()

            await app.checkout.submit()

            await expect(alerts.terms).toHaveText('Aceite os termos')
        })
    })

    test.describe('Pagamento e Confirmação', () => {
        test.beforeEach(async ({ app }) => {
            await app.hero.open()
        })

        test('deve criar um pedido com sucesso para pagamento à vista', async ({ app }) => {
            const customer = {
                name: 'Jack',
                lastname: 'Black',
                email: 'jack.black@avista.com',
                document: '05366127068',
                phone: '(11) 91999-9999',
                paymentMethod: 'À Vista',
                totalPrice: 'R$ 40.000,00'
            }

            await deleteOrderByEmail(customer.email)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer, { acceptTerms: false })
            await app.checkout.expectSummaryTotal(customer.totalPrice)
            await app.checkout.acceptTerms()
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Aprovado!')
        })

        test('deve aprovar automaticamente o crédito quando o score do CPF for maior que 700 no financiamento', async ({ app }) => {
            const customer = {
                name: 'Steve',
                lastname: 'Jobs',
                email: 'teste@fiananciamento.dev',
                document: '05366127068',
                phone: '(11) 91999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(701)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Aprovado!')
        })

        test('deve encaminhar para análise de crédito quando o score do CPF for entre 501 e 700 no financiamento', async ({ app }) => {
            const customer = {
                name: 'Tony',
                lastname: 'Stark',
                email: 'tony.stark@fiananciamento.dev',
                document: '67688755077',
                phone: '(11) 91999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(501)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido em Análise!')
        })

        test('deve reprovar o crédito quando o score do CPF for menor ou igual a 500', async ({ app }) => {
            const customer = {
                name: 'Richard',
                lastname: 'Geere',
                email: 'richard@financiamento.dev',
                document: '39434745004',
                phone: '(11) 99999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(500)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Reprovado!')
        })

        test('deve reprovar o crédito quando o score do CPF for menor ou igual a 500 no financiamento com entrada menor que 50%', async ({ app }) => {
            const customer = {
                name: 'Louise',
                lastname: 'Monteiro',
                email: 'louiselucianamonteiro@financiamento.dev',
                document: '55162081655',
                phone: '(11) 99999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00',
                downPayment: '19000'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(500)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Reprovado!')
        })

        test('deve aprovar o crédito quando o score do CPF for menor ou igual a 500 no financiamento com entrada igual a 50%', async ({ app }) => {
            const customer = {
                name: 'Maria',
                lastname: 'Novaes',
                email: 'maria_novaes@financiamento.dev',
                document: '72965514295',
                phone: '(11) 99999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00',
                downPayment: '20000'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(500)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Aprovado!')
        })

        test('deve aprovar o crédito quando o score do CPF for menor ou igual a 500 no financiamento com entrada maior que 50%', async ({ app }) => {
            const customer = {
                name: 'Enzo',
                lastname: 'Costa',
                email: 'enzo.costa@financiamento.dev',
                document: '71021034177',
                phone: '(11) 99999-9999',
                paymentMethod: 'Financiamento',
                totalPrice: 'R$ 40.000,00',
                downPayment: '30000'
            }

            await deleteOrderByEmail(customer.email)
            await app.mock.creditAnalysis(100)
            await app.configurator.expectPrice(customer.totalPrice)
            await app.configurator.finishConfigurator()
            await app.checkout.expectLoaded()

            await app.checkout.fillCheckoutForm(customer)
            await app.checkout.submit()

            await app.checkout.expectResult('Pedido Aprovado!')
        })
    })
})