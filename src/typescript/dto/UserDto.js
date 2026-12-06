export class UserDto {
    constructor(name, email, pictureUrl, createdAt, // Přijímáme cokoli z vnějšku (JSON/Firebase)
    roles) {
        this.name = name;
        this.email = email;
        this.pictureUrl = pictureUrl;
        this.roles = roles;
        // 1. Pokusíme se vytvořit datum
        const parsedDate = new Date(createdAt);
        // 2. Kontrola, zda je datum validní
        // isNaN(parsedDate.getTime()) je nejspolehlivější check na "Invalid Date"
        if (isNaN(parsedDate.getTime())) {
            console.warn(`UserDto: Neplatné datum vytvoření pro uživatele ${name}. Nastavuji aktuální čas.`);
            this.createdAt = new Date(); // Fallback na dnešek, aby aplikace nespadla
        }
        else {
            this.createdAt = parsedDate;
        }
    }
}
