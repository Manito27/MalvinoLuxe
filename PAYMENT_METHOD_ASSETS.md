# Payment method logo sources

- `public/payment-methods/visa.svg` and `paypal.svg`: [Simple Icons](https://github.com/simple-icons/simple-icons) SVGs, downloaded from its CDN. Simple Icons provides its artwork under CC0; brand names and marks remain the property of their owners.
- `public/payment-methods/mb-way.svg`: SIBS MB WAY logo distributed through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Logo_MBWay.svg), sourced there to SIBS. The [SIBS brand guide](https://www.docs.pay.sibs.com/portugal/our-brands/mb-way-brandbook/brand-mb-way/) requires review before public launch.
- `public/payment-methods/apple-pay.svg`: Apple Pay mark downloaded from [Apple's official marketing assets](https://developer.apple.com/apple-pay/marketing/). The supplied artwork is kept unchanged; follow Apple's usage guidelines before enabling live payments.

These methods are exposed only while the backend's test payment mode is enabled. They do not call payment APIs or charge a customer.
