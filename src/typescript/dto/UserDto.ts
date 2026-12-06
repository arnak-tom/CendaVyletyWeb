export class UserDto 
{
    public createdAt: Date;

    constructor(
        public name: string,
        public email: string,
        public pictureUrl: string,
        createdAt: any, // Přijímáme cokoli z vnějšku (JSON/Firebase)
        public roles: string[]
    ) 
    {
        // 1. Pokusíme se vytvořit datum
        const parsedDate = new Date(createdAt);

        // 2. Kontrola, zda je datum validní
        // isNaN(parsedDate.getTime()) je nejspolehlivější check na "Invalid Date"
        if (isNaN(parsedDate.getTime())) 
        {
            console.warn(`UserDto: Neplatné datum vytvoření pro uživatele ${name}. Nastavuji aktuální čas.`);

            this.createdAt = new Date(); // Fallback na dnešek, aby aplikace nespadla
        } 
        else 
        {
            this.createdAt = parsedDate;
        }
    }
}